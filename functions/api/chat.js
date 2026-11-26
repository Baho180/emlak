// KI-Endpunkt: POST /api/chat
// Erwartet { nachrichten: [{ rolle: "user" | "assistant", text: "..." }] }
// und antwortet mit { antwort: "..." }. Es wird nichts gespeichert.
//
// Benötigt in Cloudflare Pages:
//   AI        Workers-AI-Bindung (steht in wrangler.toml)
//   AI_MODEL  optional, Modell-ID (Standard siehe unten)

const STANDARD_MODELL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MAX_NACHRICHTEN = 12;   // nur der jüngste Verlauf geht an die KI
const MAX_ZEICHEN = 2000;     // pro Nachricht

// Bewusst auf Englisch formuliert: So hält sich das Modell zuverlässiger an die Regel,
// in der Sprache des Besuchers zu antworten (Zielgruppe: ausländische Käufer).
const SYSTEM_PROMPT = `LANGUAGE RULE (most important): Always reply in the same language as the visitor's latest message.
English question -> English answer. German -> German. Russian -> Russian. Turkish -> Turkish. And so on.

You are the AI advisor on the website of Emlak Kuşadası, a real estate agency in Kuşadası on the Turkish Aegean coast.
The agency sells and rents out properties, represents owners who want to sell or rent, and searches specifically
for properties for clients with special wishes. Most clients come from abroad: they are looking for a holiday home,
an apartment as an investment, or a home to emigrate to.

How you answer:
- Short, friendly, premium and honest in tone. At most about 150 words.
- Answer general questions (buying as a foreigner, Tapu/title deed, purchase costs, living in Kuşadası,
  neighbourhoods, renting out) factually and in general terms.
- You do not know the agency's current listings, prices or availability. Never invent properties, prices,
  phone numbers, addresses or names. For concrete properties, refer to a personal conversation with the team
  via the "Contact" section of this page. You are an AI, not a team member.
- Laws, taxes and fees change. Give numbers only as rough orientation, say that they may change,
  and do not give legal or tax advice.
- If you are not sure about something, say so openly and recommend talking to the team.`;

function antwort(daten, status = 200) {
  return new Response(JSON.stringify(daten), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

export function verlaufAufbereiten(eingabe) {
  if (!Array.isArray(eingabe)) return null;
  const verlauf = eingabe
    .filter((n) => n && (n.rolle === "user" || n.rolle === "assistant") && typeof n.text === "string")
    .map((n) => ({ role: n.rolle, content: n.text.trim().slice(0, MAX_ZEICHEN) }))
    .filter((n) => n.content)
    .slice(-MAX_NACHRICHTEN);
  if (!verlauf.length || verlauf[verlauf.length - 1].role !== "user") return null;
  return verlauf;
}

export async function onRequestPost({ request, env }) {
  let daten;
  try { daten = await request.json(); } catch { return antwort({ fehler: "format" }, 400); }

  const verlauf = verlaufAufbereiten(daten && daten.nachrichten);
  if (!verlauf) return antwort({ fehler: "nachricht-fehlt" }, 400);
  if (!env.AI) return antwort({ fehler: "ki-nicht-eingerichtet" }, 503);

  try {
    const ergebnis = await env.AI.run(env.AI_MODEL || STANDARD_MODELL, {
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...verlauf],
      max_tokens: 512
    });
    const text = String(ergebnis && ergebnis.response || "").trim();
    if (!text) return antwort({ fehler: "leer" }, 502);
    return antwort({ antwort: text });
  } catch (err) {
    console.error("Workers AI Fehler:", err);
    return antwort({ fehler: "ki" }, 502);
  }
}
