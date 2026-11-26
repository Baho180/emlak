// Kurzer Lebenszeichen-Check: GET /api/health
// Zeigt, ob die Seite läuft und ob die Workers-AI-Bindung eingerichtet ist.
export function onRequestGet({ env }) {
  return new Response(JSON.stringify({ ok: true, ai: Boolean(env.AI), modell: env.AI_MODEL || null }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
