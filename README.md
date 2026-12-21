# rundume

**Gruppe:** Mathias Schilter (Design), Felix Steiner (Technik)

**Modul:** STUW1 / Digital Ideation / Herbstsemester 2026

## Kurzbeschrieb

rundume ist eine mobile Web-App für spontane Treffen: Finde Aktivitäten in deiner Nähe, mach mit oder starte eine eigene und lerne Leute kennen, die Lust auf dasselbe haben.

Live: https://app.rundume.ch

## Screenshots

<p>
	<img src="docs/screenshots/hochformat-1.png" alt="Hochformat: Karte mit Aktivitäten in Luzern" width="180" />
	<img src="docs/screenshots/hochformat-2.png" alt="Hochformat: Kalender mit den kommenden Aktivitäten" width="180" />
	<img src="docs/screenshots/hochformat-3.png" alt="Hochformat: Detailseite einer Aktivität" width="180" />
	<img src="docs/screenshots/hochformat-4.png" alt="Hochformat: Kategorien" width="180" />
</p>
<p>
	<img src="docs/screenshots/querformat-1.png" alt="Querformat: die App im Handy-Rahmen auf dem Desktop" width="740" />
</p>

## Präsentation

Die Präsentation liegt unter [docs/praesentation/](docs/praesentation/).

## Landingpage

Die Landingpage [rundume.ch](https://rundume.ch) hat ein eigenes Repo: [di_26h_stuw1_rundume-landingpage](https://github.com/felixsdev/di_26h_stuw1_rundume-landingpage) (lokal im Ordner neben diesem). Sie ist eine statische Nuxt-Seite (`nuxt generate`) mit Scroll-Animationen (GSAP), läuft ebenfalls auf Cloudflare Workers und übernimmt Farben, Schriften und Icons aus dieser App.

## Technische Architektur

### Überblick

```mermaid
flowchart LR
	B["Browser<br/>(Handy oder Desktop)"]
	W["Cloudflare Worker<br/>Nuxt 4: Seiten + /api"]
	DB[("Supabase<br/>Postgres, Auth, Realtime")]
	R2[("Cloudflare R2<br/>Fotos")]
	MB["Mapbox<br/>Karte, Ortssuche"]

	B -- "Seiten, /api" --> W
	W -- "Secret Key" --> DB
	W -- "Fotos speichern" --> R2
	B -- "Login" --> DB
	DB -. "Chat live (Realtime)" .-> B
	B -- "Fotos laden" --> R2
	B -- "Kacheln, Suche" --> MB
```

| Bereich         | Technik                                                           |
| --------------- | ----------------------------------------------------------------- |
| Frontend        | Nuxt 4 (Vue 3, TypeScript), Tailwind CSS 4, Nuxt Icon, Nuxt Fonts |
| Backend         | Server-Routen von Nuxt (Nitro) in `server/api/`                   |
| Daten und Login | Supabase: Postgres, Auth, Realtime                                |
| Karte und Orte  | Mapbox GL JS, Mapbox Geocoding API                                |
| Fotos           | Cloudflare R2 (Speicherort EU), angesprochen mit aws4fetch        |
| Sprachen        | Nuxt i18n: Deutsch (Schweiz) und Englisch                         |
| Hosting         | Cloudflare Workers unter https://app.rundume.ch                   |

Die App ist eine Web-App, die sich wie eine native App anfühlen soll: auf dem Handy im Vollbild (Web-App-Manifest, auf den Homescreen legbar), auf dem Desktop in einem Handy-Rahmen.

### Ordnerstruktur

| Ordner                | Inhalt                                                                   |
| --------------------- | ------------------------------------------------------------------------ |
| `app/pages/`          | Seiten, eine Datei pro URL                                               |
| `app/components/`     | Bausteine, nach Funktion geordnet (Activity, Chat, Map, Profile, Ui …)   |
| `app/composables/`    | Daten und Logik für die Seiten (`useActivities`, `useChat`, `useAuth` …) |
| `server/api/`         | die eigene API (57 Routen)                                               |
| `server/utils/`       | Prüfungen und Helfer für die API (Login, Rechte, Validierung, Fotos)     |
| `shared/`             | Typen und Funktionen, die Browser und Server gemeinsam nutzen            |
| `i18n/locales/`       | alle Texte der App, Deutsch und Englisch                                 |
| `supabase/schema.sql` | Abbild der Datenbank (Tabellen, Funktionen, Trigger)                     |
| `docs/`               | Styleguide, Deployment, SEO, Audits, Screenshots, Präsentation           |

### Datenfluss: alles über die eigene API

Der Browser liest und schreibt nie direkt in der Datenbank. In Supabase ist Row Level Security eingeschaltet, aber ohne Policies: Niemand ausser dem Server (mit dem geheimen Schlüssel) kommt an die Tabellen. Jede Anfrage geht so:

1. Eine Seite ruft ein Composable auf (z. B. `useActivities`).
2. Das Composable lädt die Daten mit `useFetch` von `/api/…`.
3. Die Server-Route prüft selbst, wer fragt (`requireUser` liest das Login-Cookie, Helfer wie `requireOwnActivity` prüfen die Rechte), validiert die Eingaben und fragt erst dann Supabase ab.

So liegt jede Regel (wer sieht welche Aktivität, wer darf was ändern) an einer Stelle im Code. Schritte, die zusammengehören, laufen als SQL-Funktion in einem Durchgang in der Datenbank (`create_activity`, `join_activity`, `accept_request` …); ihre Fehlercodes übersetzt der Server in verständliche Meldungen.

### Datenmodell

| Tabelle                                                                               | Zweck                                                  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `profiles`                                                                            | Profil zu jedem Login: Name, Foto, Interessen, Sprache |
| `activities`, `activities_has_categories`                                             | Aktivitäten mit Ort, Zeit, Kategorien                  |
| `activity_participants`                                                               | wer mitmacht oder angefragt hat                        |
| `categories`                                                                          | Kategorien (Sport, Natur, Kultur …)                    |
| `chat_messages`                                                                       | Chat pro Aktivität                                     |
| `groups`, `group_members`, `group_invites`, `group_messages`, `groups_has_categories` | Gruppen mit Einladungen und eigenem Chat               |
| `direct_chats`, `direct_messages`                                                     | Direktnachrichten zwischen zwei Personen               |
| `friendships`, `blocks`                                                               | Freundschaften und blockierte Personen                 |
| `notification_dismissals`                                                             | gelesene Benachrichtigungen                            |

Indexe, Trigger und Funktionen leben nur im Supabase-Projekt. `supabase/schema.sql` ist ein Abbild davon, die TypeScript-Typen (`shared/types/database.types.ts`) werden daraus erzeugt.

### Login

Login mit E-Mail und Passwort über Supabase Auth. Bei der Registrierung kommt ein Code per Mail. Die Sitzung liegt in einem Cookie, das der Server bei jeder API-Anfrage liest. Geschützte Seiten haben die Middleware `auth`, und nach dem ersten Login führt das Onboarding durch Profil und Interessen.

### Chat in Echtzeit

Es gibt drei Arten von Chats: pro Aktivität, pro Gruppe und direkt zwischen zwei Personen. Nachrichten werden über die API gesendet und gespeichert. Danach schickt der Server sie über Supabase Realtime (Broadcast) an einen privaten Kanal. Der Browser hört nur zu. Wer einen Kanal hören darf, prüft eine Policy in der Datenbank (nur Mitglieder des Chats).

### Karte und Orte

Die Startseite zeigt die Aktivitäten auf einer Mapbox-Karte. Die Kartenbibliothek (rund 1.9 MB) lädt erst, wenn die Karte gebraucht wird. Orte sucht die App über die Mapbox Geocoding API (Gemeinden in der Schweiz und Adressen). Die Ergebnisse werden nur angezeigt, nicht gespeichert.

### Fotos

Der Browser verkleinert jedes Foto vor dem Hochladen und macht zusätzlich ein Vorschaubild mit 320 px (`app/utils/resizePhoto.ts`). Der Server legt beide in Cloudflare R2 ab (`server/utils/photo.ts`). Listen zeigen das Vorschaubild, Detailseiten das ganze Foto. Geladen werden die Bilder direkt von https://photos.rundume.ch.

### Mehrsprachigkeit

Kein Text ist fest im Code. Jeder Text ist ein Schlüssel in `i18n/locales/` (`en.json` und `de.json`), auch die Fehlermeldungen des Servers. Beide Sprachen nutzen dieselben URLs, die Wahl wird im Cookie `lang` und im Profil gespeichert. Das Skript `npm run check:i18n` prüft, dass beide Sprachdateien dieselben Schlüssel haben.

### Geschwindigkeit

- Schon besuchte Seiten öffnen sofort mit den letzten Daten und laden im Hintergrund neu (`app/utils/staleWhileRevalidate.ts`).
- Berührt oder überfährt man einen Link, lädt die App die Daten der nächsten Seite schon vor (`app/plugins/prefetch.client.ts`).
- Grosse Teile wie die Karte und das Maskottchen Chummli laden erst, wenn sie gebraucht werden. Die Schriften werden mit der App ausgeliefert, nicht von Google geladen.

### Sicherheit und Datenschutz

- Datenbank nur über den Server, siehe oben.
- Strenge Sicherheits-Header mit Content Security Policy (`nuxt.config.ts`).
- Schreibende Anfragen an die API müssen von einer Seite der App kommen, als Schutz gegen CSRF (`server/middleware/sameOrigin.ts`).
- Ausgeloggt sieht man keine Personen. Aktivitäten nur für Mitglieder sind nicht öffentlich, und man kann andere blockieren.
- Geheime Schlüssel liegen nur im Cloudflare-Dashboard, nie in Git.
- Private Seiten (Profile, Chats, Einstellungen …) sind für Suchmaschinen gesperrt ([SEO.md](docs/SEO.md)).

### Hosting und Deployment

Die App läuft auf Cloudflare Workers (Free Plan). Jeder Push auf `main` baut und veröffentlicht sie automatisch (Workers Builds). Vor dem Push prüft `npm run check` Formatierung, Übersetzungen, Typen, den Build und das Deployment. Details in [DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Hergang

| Datum (2026) | Schritt                                                                                |
| ------------ | -------------------------------------------------------------------------------------- |
| 4. November  | Start: Nuxt mit Supabase, erste API-Routen, Seiten und Navigation                      |
| 9.–13. Nov.  | Login, Kalender, Onboarding mit Interessen, Schutz gegen CSRF                          |
| 20. Nov.     | Karte mit Mapbox, Aktivitäten über SQL-Funktionen                                      |
| 24.–26. Nov. | Fotos in R2, Chat in Echtzeit, Direktnachrichten                                       |
| 1.–3. Dez.   | Freundschaften, Benachrichtigungen, Gruppen mit Einladungen                            |
| 4. Dez.      | Zweisprachig (Deutsch und Englisch), Maskottchen Chummli                               |
| 5.–7. Dez.   | Umzug auf Cloudflare Workers (app.rundume.ch), Blockieren, Sitemap, Vorladen von Daten |
| bis 21. Dez. | Feinschliff an Gestaltung, Tempo und Texten                                            |

Insgesamt rund 860 Commits, jeder mit einer einzelnen Änderung.

### Arbeitsweise

Programmiert haben wir mit Claude Code. Damit die KI bei jedem Schritt dieselben Regeln einhält, liegen sie im Repo: `CLAUDE.md` beschreibt Architektur und Fallstricke, [STYLEGUIDE.md](docs/STYLEGUIDE.md) die Gestaltung (Farben, Schriften, Abstände), [DOCS.md](docs/DOCS.md) die Links zur offiziellen Dokumentation. Mit den Prompts in [AUDITS.md](docs/AUDITS.md) prüfen wir den Code regelmässig auf Sicherheit, Konventionen, Texte, Gestaltung und Tempo.

## Deklaration von geistigem Eigentum

Wir erklären, dass wir diese Arbeit selbstständig erstellt haben. Alle Quellen und Hilfsmittel sind angegeben:

- Beim Programmieren haben wir KI-Werkzeuge (Claude Code) eingesetzt. Konzept, Gestaltung und Entscheide stammen von uns.
- Alle Illustrationen und Icons hat Mathias Schilter im Rahmen des Moduls gestaltet, zum Teil mit Hilfe von KI.
- Schriften: Bricolage Grotesque von Mathieu Triay (Google Fonts, SIL Open Font License) und Satoshi von der Indian Type Foundry (Fontshare, ITF Free Font License).
- Eingesetzte Software und Dienste: Nuxt, Vue und Tailwind CSS (Open Source) sowie Supabase, Mapbox und Cloudflare; es gelten jeweils ihre Lizenzen und Nutzungsbedingungen.

## Copyright

© 2026 Felix Steiner, Mathias Schilter. Alle Rechte vorbehalten.
