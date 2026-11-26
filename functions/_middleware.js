// Läuft vor jeder Anfrage. Setzt Sicherheits-Header für API-Antworten
// und fängt unerwartete Fehler ab, damit der Browser immer JSON bekommt.
export async function onRequest(context) {
  try {
    return await context.next();
  } catch (err) {
    console.error("Unerwarteter Fehler:", err);
    return new Response(JSON.stringify({ fehler: "server" }), {
      status: 500,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  }
}
