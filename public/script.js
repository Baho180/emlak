document.getElementById("year").textContent = String(new Date().getFullYear());

// Kopfzeile: über dem Hero transparent, beim Scrollen hell.
const kopf = document.getElementById("kopf");
const kopfAnpassen = () => kopf.classList.toggle("gescrollt", window.scrollY > 40);
window.addEventListener("scroll", kopfAnpassen, { passive: true });
kopfAnpassen();

// Chat mit dem KI-Endpunkt /api/chat (functions/api/chat.js).
// Der Verlauf lebt nur im Browser-Tab und wird bei jeder Frage mitgeschickt.
const form = document.getElementById("chat-form");
const feld = document.getElementById("frage");
const knopf = form.querySelector("button");
const verlaufEl = document.getElementById("verlauf");
const verlauf = [];

const FEHLERTEXTE = {
  "ki-nicht-eingerichtet": "Der KI-Assistent ist noch nicht eingerichtet.",
  default: "Das hat leider nicht geklappt. Bitte versuchen Sie es gleich noch einmal."
};

function zeigen(text, klasse) {
  const p = document.createElement("p");
  p.className = "msg " + klasse;
  p.textContent = text;
  verlaufEl.appendChild(p);
  verlaufEl.scrollTop = verlaufEl.scrollHeight;
  return p;
}

// Vorschlags-Knöpfe schicken ihre Frage direkt ab.
document.querySelectorAll("#vorschlaege button").forEach((b) => {
  b.addEventListener("click", () => {
    if (knopf.disabled) return;
    feld.value = b.textContent;
    form.requestSubmit();
  });
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = feld.value.trim();
  if (!text) return;
  feld.value = "";
  zeigen(text, "msg-user");
  verlauf.push({ rolle: "user", text });
  knopf.disabled = true;
  const warte = zeigen("…", "msg-assistant");
  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nachrichten: verlauf })
    });
    const daten = await r.json().catch(() => ({}));
    if (!r.ok || !daten.antwort) throw new Error(daten.fehler || "default");
    warte.textContent = daten.antwort;
    verlauf.push({ rolle: "assistant", text: daten.antwort });
  } catch (err) {
    verlauf.pop(); // fehlgeschlagene Frage nicht im Verlauf behalten
    warte.className = "msg msg-fehler";
    warte.textContent = FEHLERTEXTE[err.message] || FEHLERTEXTE.default;
  } finally {
    knopf.disabled = false;
    feld.focus();
  }
});
