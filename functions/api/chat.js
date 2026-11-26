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

// TODO: Rolle und Ton des Assistenten für die Immobilien-Seite festlegen.
const SYSTEM_PROMPT = `Du bist der freundliche KI-Assistent von Emlak, einer Webseite rund um Immobilien.
Du hilfst Besuchern bei Fragen zu Kauf, Verkauf, Vermietung und Bewertung von Immobilien.
Antworte auf Deutsch, kurz, klar und ehrlich. Wenn du etwas nicht sicher weißt, sag das
und empfiehl ein persönliches Gespräch. Gib keine Rechts- oder Steuerberatung.`;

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
