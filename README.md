# rundume

**Was lauft rundume?**

**Team:** Mathias Schilter (Design), Felix Steiner (Development)

**Modul:** STUW1 / Digital Ideation / Herbstsemester 2026

rundume ist eine mobile Web-App für spontane Treffen: Finde Aktivitäten in deiner Nähe, mach mit oder starte eine eigene und lerne Leute kennen, die Lust auf dasselbe haben. Basketball im Park, Kaffee am Morgen, Wanderung am Samstag: Wer etwas unternimmt, postet es als Aktivität. So bringt rundume Menschen raus aus dem Chat und rein ins echte Leben.

| Was          | Wo                                                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| App          | https://app.rundume.ch                                                                                                              |
| Landingpage  | https://rundume.ch, eigenes Repo: [di_26h_stuw1_rundume-landingpage](https://github.com/felixsdev/di_26h_stuw1_rundume-landingpage) |
| Präsentation | [docs/praesentation/](docs/praesentation/)                                                                                          |
| Screencast   | [docs/screenshots/screencast.mp4](docs/screenshots/screencast.mp4) (2:12 min)                                                       |

<p>
	<img src="docs/screenshots/hochformat-1.png" alt="Hochformat: Map mit Aktivitäten in Luzern" width="180" />
	<img src="docs/screenshots/hochformat-2.png" alt="Hochformat: Kalender mit den kommenden Aktivitäten" width="180" />
	<img src="docs/screenshots/hochformat-3.png" alt="Hochformat: Detailseite einer Aktivität" width="180" />
	<img src="docs/screenshots/hochformat-4.png" alt="Hochformat: Kategorien" width="180" />
</p>
<p>
	<img src="docs/screenshots/querformat-1.png" alt="Querformat: die App im Handy-Frame auf dem Desktop" width="740" />
</p>

## Inhalt

1. [Konzeptions- und Designprozess](#1-konzeptions--und-designprozess)
2. [Technische Architektur](#2-technische-architektur)
3. [Reflexion](#3-reflexion)
4. [Rechtliches](#4-rechtliches)

## 1. Konzeptions- und Designprozess

### Warum dieses Projekt?

- **Soziales Bedürfnis:** Jeder hat das Bedürfnis nach Austausch, und die App gibt uns eine weitere Möglichkeit dafür.
- **Verabredungen bleiben im Vordergrund:** Freundesgruppen haben viele Ideen, bringen sie aber selten in die Realität.
- **Spontanität:** Dein Date hat abgesagt, aber du möchtest trotzdem raus.
- **Nischenhobbys:** Auch für unpopuläre Hobbys findet man Anschluss.
- **Neue Hobbys:** Du probierst mal frische Aktivitäten aus.
- **Integration:** Zugezogene kommen eventuell schneller in die Mitte der Gesellschaft.

### Konkurrenzanalyse

Apps mit ähnlichem Prinzip werden genutzt, der Bedarf ist also da. Unsere Lücke: spontane, lokale, kleine Treffen.

| App       | Prinzip                                                          | Was uns fehlt                                                                    |
| --------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| gathered  | Öffentliche Events in der Nähe, mit Tickets direkt in der App    | Events in der Schweiz                                                            |
| Meetup    | Feste Gruppen mit wiederkehrenden Events, weltweit und in Luzern | Viel Networking und Business, wirkt eher formell. Eine Gruppe zu gründen kostet. |
| Sidequest | Erlebnisse sammeln und teilen, eine Art Strava für Abenteuer     | Mehr Logbuch für eigene Erlebnisse als Leute vor Ort treffen                     |

### Zielgruppe

- **20 bis 35:** offen für Neues, unternehmungslustig, abenteuerlustig.
- **Zugezogene und Expats:** Hält der Name «rundume» Expats ab? Die Bedeutung fehlt ihnen. Darum gibt es die App auch auf Englisch, dazu eine Zeile wie «Meet people around you». Ein lokaler Name soll aber auch helfen, weil er sagt «das ist von hier», und so beim Integrieren hilft.

Spontan und mit fremden Leuten: Damit die Hürde sinkt, braucht es ein vertrauenswürdiges Design und Sicherheitsfeatures. Ideen dafür waren ein Sicherheitslink und eine ID-Verifikation (siehe [Ausblick](#ausblick)).

<p>
	<img src="docs/praesentation/bilder/onboarding.png" alt="Onboarding: «Zäme isch's schöner.» mit dem Maskottchen Chummli" width="180" />
	<img src="docs/praesentation/bilder/sicherheitslink.png" alt="Skizze Sicherheitslink: ausgewählte Kontakte sehen, wo man ist und was man macht" width="180" />
</p>

### Szenarien

Drei Personas zeigen die wichtigsten Wege durch die App:

| Persona                                                       | Situation                                                                                                     | Weg durch die App                                                                                                                                                |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lea, 26**, Pflegefachfrau, arbeitet Schicht                 | Dienstag, 17 Uhr. Ihre Freunde arbeiten. Sie weiss nicht, was sie machen will, nur wie: ruhig und mit Leuten. | **Stimmung wählen** (Energie tief, Sozial hoch, Abenteuer egal) → auf der **Map** einen Spieleabend finden (5 von 8 dabei) → **anfragen** und im Chat nachfragen |
| **Arjun, 31**, Software Engineer, seit drei Monaten in Luzern | Freitagabend. Das Wochenende ist leer. Er weiss genau, was er will: raus in die Berge, mit Leuten.            | App auf **Englisch** stellen → **Kategorie** Outdoor wählen, «Schlitteln auf der Rigi» finden → **mitmachen**, im Chat die Route zum Treffpunkt                  |
| **Nora, 29**, Grafikerin, plant gern für ihre Freunde         | Sonntagabend. Im Gruppenchat wieder «Mir sötted mal Fondue mache!», zehn Herzen, keine Antwort.               | **Aktivität erstellen** (Name, wann, wo) → **nur für ihre Gruppe** sichtbar machen → **Link teilen** in der privaten Insta-Story                                 |

### Namensfindung

- **Schweizerdeutsch:** «rundume» klingt nach hier und nicht nach Silicon Valley. Man hört sofort, dass die App von hier kommt.
- **Sagt, was die App macht:** «Was lauft rundume?» fragt man, wenn man wissen will, was in der Nähe los ist. Genau das zeigt die App.
- **Kurz und einfach:** Kurze, leicht aussprechbare Namen werden besser erinnert und positiver bewertet.

<p>
	<img src="docs/praesentation/bilder/namensfindung.png" alt="Namensfindung: Sammlung von Namensideen wie ufzmal.ch, joinr und träff" width="560" />
</p>

### Gestaltung

- **Stimmung:** Die App soll Spontanität vermitteln, in drei Stimmungen: gesellig, aktiv, abenteuerlich. Dieselben drei Achsen (Energie, Sozial, Abenteuer) stecken im Mood-Filter, mit dem man Aktivitäten nach Stimmung findet.
- **Schrift:** Bricolage Grotesque für Titel, Satoshi für Fliesstext.
- **Illustrationen:** Von Hand gezeichnet, dazu das Maskottchen Chummli.
- **Branding:** Logo und Farben gelten für die App und die Landingpage [rundume.ch](https://rundume.ch).

<p>
	<img src="docs/praesentation/bilder/chummli-1.png" alt="Maskottchen Chummli jongliert" width="140" />
	<img src="docs/praesentation/bilder/chummli-2.png" alt="Maskottchen Chummli auf dem Velo" width="180" />
	<img src="docs/praesentation/bilder/chummli-3.png" alt="Maskottchen Chummli liegt am Boden" width="180" />
	<img src="docs/praesentation/bilder/mood-filter.png" alt="Mood-Filter mit den drei Achsen Energie, Sozial und Abenteuer" width="140" />
</p>
<p>
	<img src="docs/praesentation/bilder/landingpage.png" alt="Landingpage rundume.ch mit Logo: «Zämme isches schöner.»" width="560" />
</p>

### Vom Wireframe zur App

1. **Brainstorming** zu Funktionen und Zielgruppe.
2. **Wireframes** für die wichtigsten Seiten.
3. **Experimente** mit Layouts und Stilen.
4. **User Tests** zu offenen Konzeptfragen, zum Beispiel ob die App mit der Map oder mit den Kategorien beginnt.
5. **Finale App:** Das Design wurde Schritt für Schritt umgesetzt. Farben, Fonts und Abstände sind im [Styleguide](CLAUDE/STYLEGUIDE.md) festgehalten.

**Brainstorming:** Funktionen und Kategorien

<p>
	<img src="docs/praesentation/bilder/brainstorming-funktionen.png" alt="Brainstorming: Post-its zu Funktionen wie Radius, Filter, Profil und Chat" width="360" />
	<img src="docs/praesentation/bilder/brainstorming-kategorien.png" alt="Brainstorming: Post-its mit den Kategorien" width="360" />
</p>

**Wireframes:** Liste, Aktivität erstellen, Gruppen, Filter

<p>
	<img src="docs/praesentation/bilder/wireframe-liste.png" alt="Wireframe: Liste der Aktivitäten" width="160" />
	<img src="docs/praesentation/bilder/wireframe-erstellen.png" alt="Wireframe: Aktivität erstellen" width="160" />
	<img src="docs/praesentation/bilder/wireframe-gruppen.png" alt="Wireframe: Gruppen" width="160" />
	<img src="docs/praesentation/bilder/wireframe-filter.png" alt="Wireframe: Filter nach Kategorien" width="160" />
</p>

**Experimente:** Farben und Skizzenstil

<p>
	<img src="docs/praesentation/bilder/experiment-farben.png" alt="Experiment: Kategorien als bunte Farbflächen" width="160" />
	<img src="docs/praesentation/bilder/experiment-skizze-1.png" alt="Experiment: Kategorien als Skizzen" width="160" />
	<img src="docs/praesentation/bilder/experiment-skizze-2.png" alt="Experiment: gezeichnete Häuser als Hintergrund" width="160" />
</p>

**Wireframe zur finalen App:** die Map mit Mood-Filter

<p>
	<img src="docs/praesentation/bilder/wireframe-gruppen.png" alt="Wireframe: Gruppen" width="160" />
	<img src="docs/praesentation/bilder/zwischenstand-map.png" alt="Zwischenstand: Map mit Mood-Filter" width="160" />
	<img src="docs/praesentation/bilder/finale-map.png" alt="Finale App: Map" width="160" />
</p>

**Kategorien:** Varianten bis zur finalen Seite

<p>
	<img src="docs/praesentation/bilder/kategorien-1.png" alt="Kategorien, Variante 1: grosse farbige Karten" width="160" />
	<img src="docs/praesentation/bilder/kategorien-2.png" alt="Kategorien, Variante 2: farbige Flächen mit Illustrationen" width="160" />
	<img src="docs/praesentation/bilder/kategorien-3.png" alt="Kategorien, Variante 3: Raster auf blauem Hintergrund" width="160" />
	<img src="docs/praesentation/bilder/kategorien-final.png" alt="Kategorien in der finalen App" width="160" />
</p>

Alle Bilder in diesem Abschnitt stammen aus der [Präsentation](docs/praesentation/).

## 2. Technische Architektur

### Überblick

```mermaid
flowchart LR
	B["Browser<br/>(Mobile oder Desktop)"]
	W["Cloudflare Worker<br/>Nuxt 4: Pages + /api"]
	DB[("Supabase<br/>Postgres, Auth, Realtime")]
	R2[("Cloudflare R2<br/>Fotos")]
	MB["Mapbox<br/>Map, Geocoding"]

	B -- "Pages, /api" --> W
	W -- "Secret Key" --> DB
	W -- "Foto-Upload" --> R2
	B -- "Login" --> DB
	DB -. "Live Chat (Realtime)" .-> B
	B -- "Fotos laden" --> R2
	B -- "Tiles, Ortssuche" --> MB
```

| Bereich            | Stack                                                             |
| ------------------ | ----------------------------------------------------------------- |
| Frontend           | Nuxt 4 (Vue 3, TypeScript), Tailwind CSS 4, Nuxt Icon, Nuxt Fonts |
| Backend            | Nuxt Server Routes (Nitro) in `server/api/`                       |
| Datenbank und Auth | Supabase: Postgres, Auth, Realtime                                |
| Map und Orte       | Mapbox GL JS, Mapbox Geocoding API                                |
| E-Mails            | Resend                                                            |
| Fotos              | Cloudflare R2 (Region EU), angesprochen mit aws4fetch             |
| i18n               | Nuxt i18n: Deutsch (Schweiz) und Englisch                         |
| Hosting            | Cloudflare Workers unter https://app.rundume.ch                   |

rundume ist eine Web-App, die sich wie eine native App anfühlen soll: auf dem Handy im Fullscreen (Web App Manifest, lässt sich auf den Homescreen legen), auf dem Desktop in einem Handy-Frame. Alle Seiten rendert der Server (SSR): Er schickt fertiges HTML, das lädt schnell und ist gut für Suchmaschinen.

### Ordnerstruktur

| Ordner                | Inhalt                                                                           |
| --------------------- | -------------------------------------------------------------------------------- |
| `app/pages/`          | Seiten                                                                           |
| `app/components/`     | Components, nach Feature geordnet (Activity, Chat, Map, Profile, Ui …)           |
| `app/composables/`    | Data Fetching und Logik für die Seiten (`useActivities`, `useChat`, `useAuth` …) |
| `server/api/`         | 57 API Routes                                                                    |
| `server/utils/`       | Checks und Helpers für die API (Auth, Berechtigungen, Validierung, Fotos)        |
| `shared/`             | Types und Utils, die Browser und Server gemeinsam nutzen                         |
| `i18n/locales/`       | alle Texte der App, Deutsch und Englisch                                         |
| `supabase/schema.sql` | Snapshot der Datenbank (Tabellen, Functions, Trigger)                            |
| `CLAUDE/`             | Regeln für die KI: Styleguide, Deployment, SEO, Doku-Links, Audits               |
| `docs/`               | Screenshots und Präsentation                                                     |

### Datenfluss: alles über die eigene API

Der Browser greift nie direkt auf die Datenbank zu. In Supabase ist Row Level Security (RLS) aktiv, aber ohne Policies: Nur der Server mit dem Secret Key kommt an die Tabellen. Jeder Request läuft so ab:

1. Eine Seite ruft ein Composable auf (z. B. `useActivities`).
2. Das Composable holt die Daten mit `useFetch` von `/api/…`.
3. Die Server Route prüft selbst, wer anfragt (`requireUser` liest das Login-Cookie, Helpers wie `requireOwnActivity` prüfen die Berechtigungen), validiert den Input und fragt erst dann Supabase ab.

So liegt jede Regel (wer sieht welche Aktivität, wer darf was ändern) an einer einzigen Stelle im Code. Schritte, die zusammengehören, laufen als SQL Function in einem Durchgang in der Datenbank (`create_activity`, `join_activity`, `accept_request` …); ihre Error Codes übersetzt der Server in verständliche Fehlermeldungen. Ein Beispiel: Wenn sich zwei Personen gleichzeitig für den letzten freien Platz anmelden, sperrt `join_activity` die Aktivität kurz und prüft die Plätze, so bekommt ihn nur eine.

### Datenmodell

| Tabelle                                                                               | Zweck                                                    |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `profiles`                                                                            | Profil zu jedem Account: Name, Foto, Interessen, Sprache |
| `activities`, `activities_has_categories`                                             | Aktivitäten mit Ort, Zeit, Kategorien                    |
| `activity_participants`                                                               | wer mitmacht oder eine Anfrage gestellt hat              |
| `categories`                                                                          | Kategorien (Sport, Natur, Kultur …)                      |
| `chat_messages`                                                                       | Chat pro Aktivität                                       |
| `groups`, `group_members`, `group_invites`, `group_messages`, `groups_has_categories` | Gruppen mit Einladungen und eigenem Chat                 |
| `direct_chats`, `direct_messages`                                                     | Direct Messages zwischen zwei Personen                   |
| `friendships`, `blocks`                                                               | Freundschaften und blockierte User                       |
| `notification_dismissals`                                                             | gelesene Notifications                                   |

Indexes, Trigger und Functions existieren nur im Supabase-Projekt. `supabase/schema.sql` ist ein Snapshot davon, die TypeScript Types (`shared/types/database.types.ts`) werden direkt aus dem Projekt generiert.

### Login

Login mit E-Mail und Passwort über Supabase Auth. Bei der Registrierung kommt ein Code per Mail, verschickt über Resend, weil der eingebaute Mailversand von Supabase stark limitiert ist. Die Session liegt in einem Cookie, das der Server bei jedem API Request liest. Geschützte Seiten nutzen die Middleware `auth`, und nach dem ersten Login führt ein Onboarding durch Profil und Interessen.

### Realtime Chat

Es gibt drei Arten von Chats: pro Aktivität, pro Gruppe und Direct Messages zwischen zwei Personen. Nachrichten werden über die API gesendet und gespeichert. Danach schickt der Server sie per Supabase Realtime (Broadcast) in einen privaten Channel. Der Browser hört nur zu. Wer einen Channel abonnieren darf, prüft eine Policy in der Datenbank (nur Mitglieder des Chats).

### Map und Orte

Die Startseite zeigt die Aktivitäten auf einer Mapbox Map, mit eigenem Stil aus Mapbox Studio und 3D-Gebäuden. Die Library (rund 1.9 MB) wird erst geladen, wenn die Map gebraucht wird (Lazy Loading). Orte sucht die App über die Mapbox Geocoding API (Gemeinden in der Schweiz und Adressen). Die Resultate werden nur angezeigt, nicht gespeichert.

### Fotos

Der Browser verkleinert jedes Foto vor dem Upload auf höchstens 1600 px (WebP) und erstellt zusätzlich ein Thumbnail mit 320 px (`app/utils/resizePhoto.ts`). Der Server prüft Dateityp und Grösse (Foto höchstens 4 MB) und speichert beide in Cloudflare R2, in einem Rechenzentrum in der EU (`server/utils/photo.ts`). Listen zeigen das Thumbnail, Detailseiten das ganze Foto. Ausgeliefert werden die Bilder direkt von https://photos.rundume.ch.

### Design im Code

Tailwind CSS 4 läuft ohne die Standardfarben, -grössen und -radien; erlaubt sind nur unsere eigenen Tokens in `app/assets/css/main.css`. Die rund 120 eigenen SVG Icons und Illustrationen laufen über Nuxt Icon, die Fonts sind self-hosted und werden nicht von Google geladen.

### Mehrsprachigkeit (i18n)

Kein Text ist hard-coded. Jeder der rund 700 Texte ist ein Key in `i18n/locales/` (`en.json` und `de.json`), auch die Fehlermeldungen des Servers. Beide Sprachen nutzen dieselben URLs, die Sprachwahl wird im Cookie `lang` und im Profil gespeichert. Das Script `npm run check:i18n` prüft, dass beide Sprachdateien dieselben Keys haben.

### Performance

- Bereits besuchte Seiten öffnen sofort mit den Daten aus dem Cache und laden im Hintergrund neu (Stale-While-Revalidate, `app/utils/staleWhileRevalidate.ts`).
- Bei Hover oder Touch auf einen Link lädt die App die Daten der nächsten Seite schon vor (Prefetching, `app/plugins/prefetch.client.ts`).
- Grosse Teile wie die Map und das Maskottchen Chummli laden erst, wenn sie gebraucht werden.

### Security und Datenschutz

- Datenbankzugriff nur über den Server, siehe [Datenfluss](#datenfluss-alles-über-die-eigene-api).
- Strikte Security Headers mit Content Security Policy (`nuxt.config.ts`).
- Schreibende API Requests müssen von der eigenen Origin kommen, als Schutz gegen CSRF (`server/middleware/sameOrigin.ts`).
- Ausgeloggt sieht man keine Personen. Aktivitäten nur für Mitglieder sind nicht öffentlich, und man kann andere User blockieren.
- Secrets liegen nur im Cloudflare Dashboard, nie in Git.
- Private Seiten (Profile, Chats, Einstellungen …) sind für Suchmaschinen gesperrt ([SEO.md](CLAUDE/SEO.md)).

### Hosting und Deployment

Die App läuft auf Cloudflare Workers (Free Plan, 10 ms Rechenzeit pro Aufruf). Jeder Push auf `main` löst automatisch Build und Deployment aus (Workers Builds). Vor dem Push prüft `npm run check` Formatierung, Übersetzungen, Types, den Build und das Deployment (Dry Run). Details in [DEPLOYMENT.md](CLAUDE/DEPLOYMENT.md).

Die Landingpage [rundume.ch](https://rundume.ch) hat ein eigenes Repo: [di_26h_stuw1_rundume-landingpage](https://github.com/felixsdev/di_26h_stuw1_rundume-landingpage). Sie ist eine statische Nuxt-Site (`nuxt generate`) ohne Datenbank, Login und Keys, läuft ebenfalls auf Cloudflare Workers und übernimmt Farben, Fonts und Icons aus dieser App. Weil sie getrennt ist, kann sie sich ändern, ohne dass die App neu gebaut wird.

### Timeline

| Datum (2026) | Meilenstein                                                                         |
| ------------ | ----------------------------------------------------------------------------------- |
| 4. Nov.      | Kickoff: Nuxt mit Supabase, erste API Routes, Seiten und Navigation                 |
| 9.–13. Nov.  | Login, Kalender, Onboarding mit Interessen, Schutz gegen CSRF                       |
| 20. Nov.     | Map mit Mapbox, Aktivitäten über SQL Functions                                      |
| 23.–30. Nov. | Mood-Filter, neuer Signup mit Onboarding in Schritten, Profile überarbeitet         |
| 24.–26. Nov. | Fotos in R2, Realtime Chat, Direct Messages                                         |
| 1.–3. Dez.   | Freundschaften, Notifications, Gruppen mit Einladungen                              |
| 4. Dez.      | Zweisprachig (Deutsch und Englisch), Maskottchen Chummli                            |
| 5.–7. Dez.   | Migration auf Cloudflare Workers (app.rundume.ch), Blockieren, Sitemap, Prefetching |
| 8.–10. Dez.  | App installierbar, Desktop-Mockup, Feinschliff                                      |

### Workflow mit KI

Entwickelt haben wir mit Claude Code. Damit die KI bei jedem Schritt dieselben Regeln einhält, liegen sie im Repo:

| Was                        | Wie                                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Projektregeln              | `CLAUDE.md` beschreibt Architektur, Stolperfallen und Commit-Stil, [STYLEGUIDE.md](CLAUDE/STYLEGUIDE.md) das Design         |
| Aktuelle Doku statt Wissen | [DOCS.md](CLAUDE/DOCS.md) verlinkt die offizielle Dokumentation, weil die eingesetzten Versionen neuer sind als das Modell  |
| Kleine Commits             | Eine Änderung pro Commit, rund 860 Commits. Das macht den Verlauf nachvollziehbar.                                          |
| Hooks nach jedem KI-Edit   | Prettier, i18n-Check und Typecheck laufen auf jeder geänderten Datei                                                        |
| Regelmässige Audits        | Die Prompts in [AUDITS.md](CLAUDE/AUDITS.md) prüfen die ganze App auf Security, Konventionen, Texte, Design und Performance |

## 3. Reflexion

### Herausforderungen

- **Riesiges Projekt:** Am Anfang gab es viele Unklarheiten, darum hat es lange gedauert, bis wir ein Design aufbereiten konnten. Weil es so viel zu tun gab, war es schwer, auf Details zu achten.
- **Design vs. Usability:** Die grösste Herausforderung im Design war, Seiten mit vielen Informationen trotzdem ansprechend zu gestalten.

### Learnings

- **Konzeptfragen testen:** User Tests, zum Beispiel Map oder Kategorien als Einstieg, haben uns viel mehr gebracht als Diskussionen.
- **Architektur von Web-Apps:** Das Projekt hat unseren Horizont für Web-Apps erweitert. Wir verstehen Frameworks und Datenbanken besser und wählen einen Stack jetzt mit mehr Zuversicht.

### Ausblick

- Monetarisierung und Finanzierung klären
- Branding und Werbung klären
- Datenschutz, Impressum und Rechtliches klären
- Launch in Luzern
- Native App bauen
- Verifizierung einbauen
- Mehrsprachige E-Mails
- Moderation von Content

### Warum kein statischer Build?

Die App geben wir nicht als statischen Build (`nuxt generate`) ab, weil sie ohne Server nicht läuft. Ein statischer Build enthält nur HTML, CSS und JavaScript, aber keine Server Routes:

- **Keine Daten:** Alle Daten kommen über die 57 API Routes in `server/api/`, und nur der Server kommt an die Datenbank (siehe [Datenfluss](#datenfluss-alles-über-die-eigene-api)). Ohne Server endet jeder Aufruf von `/api/…` mit einem Fehler: keine Aktivitäten, keine Map-Punkte, keine Profile.
- **Kein Login, kein Chat, keine Fotos:** Login-Cookie, Bestätigungslink aus der E-Mail, Foto-Upload nach R2 und das Senden von Chat-Nachrichten brauchen Secret Keys. Die dürfen nur auf dem Server liegen und nie in Dateien, die der Browser lädt.
- **Kein echtes Bild der App:** Eine statische Version ginge nur mit erfundenen Beispieldaten und nachgebauten Funktionen. Das wäre eine zweite App, die nicht zeigt, was wir gebaut haben.

Statisch ist dafür die Landingpage [rundume.ch](https://rundume.ch), denn sie braucht keine Daten.

Die App bleibt sowieso online, auch nach der Abgabe: https://app.rundume.ch. Dort lässt sie sich vollständig testen, auf dem Handy oder auf dem Desktop. Den ganzen Code enthält dieses Repo, und der [Screencast](docs/screenshots/screencast.mp4) und die Screenshots zeigen die App zusätzlich.

## 4. Rechtliches

### Deklaration von geistigem Eigentum

Wir erklären, dass wir diese Arbeit selbstständig erstellt haben. Alle Quellen und Hilfsmittel sind angegeben:

- Beim Programmieren haben wir KI-Tools (Claude Code) eingesetzt. Konzept, Design und Entscheide stammen von uns.
- Alle Illustrationen und Icons hat Mathias Schilter im Rahmen des Moduls gestaltet, zum Teil mit Hilfe von KI.
- Fonts: Bricolage Grotesque von Mathieu Triay (Google Fonts, SIL Open Font License) und Satoshi von der Indian Type Foundry (Fontshare, ITF Free Font License).
- Eingesetzte Software und Services: Nuxt, Vue und Tailwind CSS (Open Source) sowie Supabase, Mapbox und Cloudflare; es gelten jeweils ihre Lizenzen und Nutzungsbedingungen.

### Copyright

© 2026 Felix Steiner, Mathias Schilter. Alle Rechte vorbehalten.
