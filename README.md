# Emlak – KI-Webseite

Fundament für die Immobilien-Webseite **Emlak** mit KI-Assistent. Gebaut wie
baho.marketing: statisches HTML/CSS/JS ohne Framework, gehostet auf **Cloudflare Pages**,
Server-Logik als **Pages Functions**. Neu dazu kommt **Workers AI** für den Chat.

```
public/                 Alles, was der Browser bekommt
  index.html            Startseite mit Chat
  styles.css            Design-Tokens (Platzhalter) + Layout
  script.js             Chat-Logik im Browser
  _headers              Sicherheits-Header für Cloudflare Pages
  assets/               Bilder und Icons
functions/              Server-Code (läuft bei Cloudflare)
  _middleware.js        Fängt Fehler ab, liefert immer JSON
  api/chat.js           POST /api/chat  → Workers AI
  api/health.js         GET  /api/health → Lebenszeichen
wrangler.toml           Cloudflare-Konfiguration (Projektname, AI-Bindung, Modell)
package.json            Befehle: npm run dev / deploy / check
.dev.vars.example       Vorlage für lokale Variablen
```

Unterschied zu baho.marketing: Die Seite liegt in `public/` statt im Hauptordner,
damit `README.md`, `wrangler.toml` und Co. nicht mit ausgeliefert werden.

## 1. Voraussetzungen (einmalig, Windows)

- **Git**: https://git-scm.com/download/win
- **Node.js** (LTS, ab Version 20): https://nodejs.org
- Ein **Cloudflare-Konto** (das gleiche wie für baho.marketing reicht)

## 2. Repository nach `C:\emlak` klonen

In PowerShell:

```powershell
cd C:\
git clone https://github.com/Baho180/emlak.git C:\emlak
cd C:\emlak
npm install
```

## 3. Lokal starten

```powershell
npx wrangler login      # einmalig, öffnet den Browser für die Cloudflare-Anmeldung
copy .dev.vars.example .dev.vars
npm run dev
```

Falls PowerShell meldet, dass die Ausführung von Skripts deaktiviert ist: statt `npm`/`npx`
einfach `npm.cmd`/`npx.cmd` verwenden (z. B. `npm.cmd run dev`).

Dann http://localhost:8788 öffnen. Workers AI läuft auch lokal immer über Cloudflare
(dafür der Login) und verbraucht dabei das kostenlose Kontingent des Kontos.

Schnelltest der API:

```powershell
curl http://localhost:8788/api/health
```

## 4. Deploy auf Cloudflare

**Variante A: Git-Anbindung (wie bei baho.marketing, empfohlen)**

1. Cloudflare-Dashboard → *Workers & Pages* → *Create* → *Pages* → *Connect to Git*
2. Repository `Baho180/emlak` wählen
3. Build-Einstellungen: Framework *None*, Build command leer lassen,
   Build output directory `public`
4. *Save and Deploy*. Ab dann geht jeder Push auf `main` automatisch live,
   jeder andere Branch bekommt eine eigene Vorschau-Adresse.
5. Die AI-Bindung und `AI_MODEL` kommen aus `wrangler.toml`. Falls das Dashboard sie
   nicht übernimmt: *Settings* → *Bindings* → *Add* → *Workers AI*, Name `AI`.

**Variante B: direkt vom Rechner**

```powershell
npm run deploy
```

Beim ersten Mal fragt Wrangler, ob das Pages-Projekt `emlak` angelegt werden soll.

Eigene Domain: im Pages-Projekt unter *Custom domains* hinzufügen.

## KI anpassen

- **Rolle und Ton**: `SYSTEM_PROMPT` in `functions/api/chat.js`
- **Modell**: `AI_MODEL` in `wrangler.toml`
  (Übersicht: https://developers.cloudflare.com/workers-ai/models/)
- **Grenzen**: `MAX_NACHRICHTEN` und `MAX_ZEICHEN` in `functions/api/chat.js`

API-Format:

```
POST /api/chat
{ "nachrichten": [ { "rolle": "user", "text": "Was kostet eine Bewertung?" } ] }
→ { "antwort": "..." }
```

## Offene Punkte vor dem Livegang

- Name, Texte, Logo und Farben für Emlak (alles in `public/` ist Platzhalter)
- **Impressum und Datenschutzerklärung** (Pflicht; Hinweis auf die KI-Verarbeitung
  durch Cloudflare in die Datenschutzerklärung aufnehmen)
- System-Prompt für den Assistenten final abstimmen
- Optional: Rate-Limit für `/api/chat` (Cloudflare *Security* → *WAF* → *Rate limiting rules*),
  damit niemand das KI-Kontingent leer fragt
- Optional: Kontaktformular mit E-Mail-Versand wie `functions/api/lead.js` bei baho.marketing
