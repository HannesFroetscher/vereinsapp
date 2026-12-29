# Projektplan: Vereinsapp – Version 1 (Trainer-App)

_Erstellt am: 2026-12-19 · Letzte Aktualisierung: 2026-12-19 (Phase 1 abgeschlossen)_

## 0. Anweisungen für den ausführenden Agenten

Du arbeitest nach diesem Plan. Er ist die einzige Wahrheitsquelle – du hast
keinen Zugriff auf das Gespräch, in dem er entstand. Halte dich an diese Regeln:

**Rollen und Modelle:**
A. Wird die Abarbeitung von einem Orchestrator koordiniert (Opus), gilt:
   Der Orchestrator delegiert APs an Subagenten und implementiert NIEMALS
   selbst. Er gibt jedem Subagenten nur dessen AP-Text plus die Abschnitte
   0–4 dieses Plans als Kontext, prüft jede Rückmeldung gegen die
   Akzeptanzkriterien des APs, bevor er abhängige APs freigibt, und pflegt
   die Statustabelle.
B. Jedes AP nennt sein Ausführungsmodell (**Modell:** sonnet | opus).
   Subagenten mit genau diesem Modell starten – Sonnet für klar
   vorgezeichnete Umsetzung, Opus wo Urteilsvermögen gefragt ist.
C. Unabhängige APs derselben Phase (keine gemeinsamen Abhängigkeiten,
   disjunkte Dateien) dürfen parallel bearbeitet werden – in Claude Code
   idealerweise in getrennten Git-Worktrees mit je eigenem Branch.
   APs, die dieselben Dateien ändern, nie parallel ausführen. Die Spalte
   „Parallel mit" in Abschnitt 8 nennt erlaubte Kombinationen.

**Arbeitsweise:**
1. Bearbeite genau EIN Arbeitspaket (AP) pro Auftrag, sofern nicht anders beauftragt.
2. Prüfe vor Beginn die Abhängigkeiten deines APs in der Statustabelle
   (Abschnitt 8). Sind sie nicht ☑, brich ab und melde das.
3. Setze deinen AP-Status auf ◐ (in Arbeit), bevor du beginnst.
4. Bleibe strikt im Scope des APs. Fällt dir Verbesserungspotenzial außerhalb
   auf, notiere es in der Übergabenotiz – setze es nicht um.
5. Beachte die Nicht-Ziele (Abschnitt 2) und Constraints (Abschnitt 3).
6. APs mit dem Vermerk **Nutzer-Schritt** enthalten Handgriffe, die nur der
   Projektinhaber (Hannes) erledigen kann (Konten anlegen, Schlüssel
   hinterlegen). Bereite alles vor, liste die Handgriffe als nummerierte
   Anleitung in der Übergabenotiz auf und setze den Status auf ✗ mit der
   Notiz „wartet auf Nutzer", bis die Schritte bestätigt sind. Erfinde nie
   Zugangsdaten oder Schlüssel.

**Tests (Pflicht, ein AP ohne bestandene Tests ist nicht fertig):**
7. Nach Abschluss: alle Akzeptanzkriterien einzeln nachweisen + die im AP
   definierten Tests durchführen. Immer zusätzlich: `npm run lint`,
   `npm run typecheck`, `npm test` und `npm run build` laufen fehlerfrei
   (sobald AP-1.1 diese Skripte angelegt hat). Bei APs mit Datenbank-
   änderungen zusätzlich `npx supabase test db` (siehe Abschnitt 3,
   Testumgebung).
8. Sieht das AP TDD vor: Tests zuerst schreiben, Fehlschlag bestätigen,
   rote Tests committen, dann implementieren bis grün. **Tests niemals
   abändern, damit sie bestehen.** Hältst du einen Test für inhaltlich
   falsch, dokumentiere das in der Übergabenotiz und stoppe – die
   Entscheidung liegt beim Nutzer/Orchestrator.
9. Ergebnis ins Testprotokoll (Abschnitt 9) eintragen.
10. Erst dann Status auf ☑. Bei Fehlschlag: Status ✗ (blockiert), Ursache in
    die Übergabenotiz, nicht mit abhängigen APs weitermachen.
11. Nach dem letzten Implementierungs-AP einer Phase zusätzlich:
    Integrationstest der Phase + Regressionscheck aller vorherigen Phasen
    (deren „lauffähiger Endzustand" muss weiterhin funktionieren).
    Eintrag ins Testprotokoll.
12. Danach folgt das Review-AP (`AP-<N>.rev`): Es wird von einem frischen
    Agenten ausgeführt, der KEINES der APs dieser Phase implementiert hat.
    Der Review-Agent arbeitet ausschließlich lesend und verändert keine
    Datei. Kritische Befunde führen zu Korrektur-APs (siehe Regel 17);
    die Phase ist erst danach abgeschlossen.

**Übergabe:**
13. Fülle die Übergabenotiz deines APs aus: was geändert wurde, getroffene
    Entscheidungen, was für Folge-APs relevant ist.
14. Hat dein AP Dateien angelegt, verschoben oder wesentlich geändert:
    aktualisiere deren Zeilen in `reference_file_map.md` (Datei | Zweck |
    wichtige Funktionen | Abhängigkeiten). Die umfassende Projekt-
    dokumentation (`DOKUMENTATION.md`) wird im Dokumentations-AP am
    Phasenende (`AP-<N>.doc`) nachgezogen.
15. Aktualisiere „Letzte Aktualisierung" im Dateikopf.
16. Git: mindestens ein Commit mit AP-ID im Text, z. B.
    `AP-1.2: Supabase-Client eingerichtet`. Arbeite auf dem Phasen-Branch
    `phase-<N>-<kurzname>` (z. B. `phase-1-fundament`); existiert er nicht,
    lege ihn vom Hauptbranch `main` an. Nach jedem abgeschlossenen AP den
    Phasen-Branch pushen (`git push -u origin <branch>`). Phasen-Branches
    erst nach bestandenem Integrationstest UND Review in `main` mergen,
    danach `main` pushen. Ein Push auf `main` löst das Deployment aus.

**Umplanung:**
17. Zeigt sich während der Ausführung, dass der Plan nicht trägt (Review-
    Befunde, blockierte APs, falsche Annahmen), werden Korrektur-APs mit
    fortlaufender Nummer ergänzt (`AP-<N>.fix1`, …) und in Statustabelle
    und Testprotokoll aufgenommen. Bestehende APs und Übergabenotizen
    werden nie gelöscht, nur ergänzt – der Plan bleibt nachvollziehbare
    Historie.

**Datenschutz (gilt für jedes AP):**
18. Die App verarbeitet Namen und Geburtsdaten minderjähriger Spieler.
    Echte Personendaten (Excel-Dateien des Vereins, Exporte, Dumps) werden
    **niemals** committet. Sie liegen nur lokal im Ordner `data/`, der in
    `.gitignore` steht. Testdaten und `supabase/seed.sql` enthalten
    ausschließlich erfundene Namen.
19. Geheimnisse (Supabase Service-Role-Key, Datenbank-Passwort) gehören nie
    ins Repository und nie in Frontend-Code. Im Frontend ist nur der
    öffentliche Anon-Key erlaubt. Die Zugriffsregeln werden immer in der
    Datenbank (Row Level Security) durchgesetzt, nie nur in der Oberfläche.

## 1. Projektziel

Eine Progressive Web App für die Trainer des Fußballvereins, die am
Smartphone (auf dem Homescreen installierbar) und im PC-Browser läuft.
Angemeldete Trainer können (1) die Anwesenheit ihrer eigenen Mannschaft
erfassen und die aller anderen Mannschaften lesen, (2) die Feldeinteilung
der Anlagen Mortin und Moos einsehen, (3) die Trainingsphilosophie des
Vereins lesen und (4) Trainingsübungen nach Kategorien durchsuchen.
Ein Admin pflegt Trainer, Mannschaften, Feldeinteilung und Inhalte.

## 2. Nicht-Ziele

- Kein Zugang für Spieler, Eltern, Vorstand oder Öffentlichkeit (das
  Rollenmodell muss aber später um Rollen erweiterbar sein).
- Keine native App und keine Veröffentlichung in App Store / Play Store.
- Keine Push-Benachrichtigungen, kein Chat, keine Nachrichtenfunktion.
- Keine Spielerbewertungen, Leistungsdaten, Verletzungs- oder Gesundheitsdaten
  als eigene Funktion. Die freien Spielernotizen (AP-2.7) sind nur für die
  Trainer der eigenen Mannschaft sichtbar (der ursprünglich geplante Hinweis
  auf Gesundheitsdaten wurde auf Wunsch des Nutzers am 19.12.2026 entfernt).
- Keine Mitglieder- oder Beitragsverwaltung, keine Zahlungen.
- Kein automatischer Abgleich mit Verbands-Spielplänen (Spiele werden
  manuell oder per einmaligem Excel-Import erfasst).
- Keine Trainingsplanung (Zusammenstellen von Übungen zu Einheiten) –
  kommt in einer späteren Version.
- Keine Busreservierung und keine Patenschafts-Verwaltung (stehen in der
  Excel-Planung des Vereins, sind aber nicht Teil von Version 1).
- Keine Selbstregistrierung: Konten entstehen nur per Einladung durch einen Admin.
- Keine Mehrsprachigkeit: Oberfläche nur auf Deutsch.

## 3. Kontext & Constraints

- **Verein & Fachbegriffe:** Fußballverein in Südtirol mit zwei Anlagen:
  *Mortin* (Plätze „Rasen Nord", „Rasen Süd", „KR Nord", „KR Süd";
  KR = Kunstrasen) und *Moos* (Plätze „Naturrasen", „Kunstrasen").
  Kabinen sind nummeriert (1, 2, 3 …). Mannschaften laut aktueller Planung
  u. a.: Bambini, KG, U6, U7, U8, U9, U9/U10, U10, U11, U12 blau, U12 weiß,
  U13, B-Jugend, A-Jugend, Junioren, Erste M., Reserve, Altherren. Die
  Liste wird vom Admin in der App gepflegt, nicht im Code fest verdrahtet.
- **Bisherige Arbeitsweise (Excel, liegt NICHT im Repo):**
  - *Anwesenheitsliste*: eine Tabelle pro Mannschaft. Spalte A Name, Spalte B
    Geburtsdatum, ab Spalte C eine Spalte pro Termin (Zeile 1 Datum, Zeile 2
    Terminart: `T` Training, `MS` Meisterschaft, `FS` Freundschaftsspiel,
    `TN` Turnier, `HAT` Hallentraining). Zellwerte je Spieler: `1` anwesend,
    `E` entschuldigt abwesend, `U` unentschuldigt abwesend, leer = kein
    Eintrag. Kapitän `C`, Vizekapitän `VC`. Auswertung: Anzahl anwesend,
    Prozent, Anzahl unentschuldigt.
  - *Gesamtplan (Feldeinteilung)*: pro Wochentag ein Raster in
    30-Minuten-Schritten von 15:00 bis 21:00, Zeilen = Plätze, Zellen =
    Mannschaft + Kabinennummer. Es gibt einen Standard-Wochenplan und einen
    tagesgenauen Plan mit Abweichungen (Heimspiele, Turniere, Sonstiges).
  - *Meisterschaftsspiele*: Spalten = Mannschaften, Zeilen = Datum, Zelle
    z. B. `15.00 in St. Martin VS Terlan`.
- **Zeitzone:** Alle Termine in `Europe/Rome`. In der DB als `timestamptz`
  bzw. `date` + `time` speichern; Anzeige immer in `Europe/Rome`.
- **Umgebung:**
  - Frontend: Node.js 22 LTS, npm, Vite 6, React 19, TypeScript 5 (strict),
    React Router 7 (Library-Modus, `createBrowserRouter`), TanStack Query 5,
    Tailwind CSS 4, `vite-plugin-pwa` (Workbox), `@supabase/supabase-js` 2.
    Versionen beim Anlegen auf die jeweils aktuelle stabile Version setzen
    und in `package.json` fixieren (kein `^` bei Hauptabhängigkeiten
    nötig, aber `package-lock.json` immer committen).
  - Backend: Supabase (gehostet, Region Frankfurt `eu-central-1`, Gratis-Stufe):
    PostgreSQL, Supabase Auth, Supabase Storage, Edge Functions (Deno).
    Datenbankänderungen ausschließlich als Migrationen in
    `supabase/migrations/` (Supabase CLI, `npx supabase migration new <name>`).
    Nie Schema-Änderungen per Hand im Dashboard.
  - Hosting Frontend: Cloudflare Pages (Gratis-Stufe), Build aus `main`
    über eine GitHub Action. (GitHub Pages scheidet aus: für private
    Repositories ist es nur mit kostenpflichtigem GitHub-Plan verfügbar.)
- **Harte Grenzen:**
  - Mobile first: jede Ansicht muss ab 360 px Breite ohne horizontales
    Scrollen bedienbar sein (Ausnahme: das Feldeinteilungs-Raster darf
    horizontal scrollen). Touch-Ziele mindestens 44 × 44 px.
  - Kein eigener Backend-Server. Logik, die Rechte braucht, steckt in
    Postgres (RLS, Funktionen) oder in Supabase Edge Functions.
  - Kein CSS-Framework außer Tailwind, keine UI-Komponentenbibliothek mit
    eigenem Design-System (Headless-Helfer wie `@headlessui/react` erlaubt).
  - Datenschutz-Regeln 18 und 19 aus Abschnitt 0.
- **Testumgebung:**
  - Frontend-Unit- und Komponententests: Vitest + `@testing-library/react`
    + `jsdom` (`npm test`).
  - Datenbank-Tests (RLS, Funktionen): pgTAP über `npx supabase test db`
    gegen die lokale Supabase-Instanz (`npx supabase start`, benötigt
    Docker). Ist in der Ausführungsumgebung kein Docker verfügbar, das in
    der Übergabenotiz vermerken und die Tests gegen das Supabase-Projekt
    `vereinsapp-dev` ausführen (`npx supabase link` auf dieses Projekt,
    dann `npx supabase db push` und `npx supabase test db --linked`).
    Niemals Tests gegen das Produktivprojekt `vereinsapp` ausführen.
  - Manuelle Klickpfade: im lokalen Dev-Server (`npm run dev`) mit
    Browser-Breite 390 px (Handy) und 1280 px (PC); Browser-Konsole muss
    frei von Errors sein.
- **Git-Strategie:** Hauptbranch `main` (geschützt durch Konvention: nur
  Merges fertiger Phasen). Branch pro Phase `phase-<N>-<kurzname>`.
  Commit pro AP mit AP-ID. Push nach jedem AP.
- **Remote-Repository:** https://github.com/HannesFroetscher/vereinsapp
  (privat, bereits angelegt, enthält `README.md` und diese `PLAN.md`).

## 4. Architekturentscheidungen

| Entscheidung | Begründung | Verworfene Alternative |
|---|---|---|
| PWA statt nativer App | Ein Code für Handy und PC, keine Store-Freigaben, Updates sofort für alle | React Native / Flutter: doppelter Aufwand für Stores, für Listen und Tabellen kein Mehrwert |
| Supabase (Postgres) als Backend | Datenbank, Login, Dateiablage aus einer Hand; Daten in der EU; Rechte per Row Level Security direkt in der DB; Gratis-Stufe reicht | Firebase: dokumentenbasiert, passt schlecht zu tabellarischen Daten; PHP/MySQL auf Webspace: Login/Rechte selbst bauen |
| Rechte über RLS mit Hilfsfunktionen `public.is_admin()` und `public.is_trainer_of(team_id)` | Eine zentrale Stelle für die Regel „eigene Mannschaft schreiben, alle lesen", testbar mit pgTAP | Rechteprüfung nur im Frontend: unsicher |
| Rollen in Tabelle `profiles.role` (`'trainer'`, `'admin'`) als Postgres-Enum `app_role` | Einfach, später um `'spieler'`, `'eltern'`, `'vorstand'` erweiterbar | Supabase Custom Claims im JWT: komplexer, Rollenwechsel erst nach Token-Refresh wirksam |
| Login E-Mail + Passwort, nur per Einladung (Signup im Supabase-Projekt deaktiviert); Einladungen über Edge Function `invite-trainer` | Nur Vereinstrainer erhalten Zugriff; Admin braucht kein Dashboard-Wissen | Magic-Link-only: unpraktisch am Platz bei schlechtem Empfang; offene Registrierung: unsicher |
| Feldeinteilung = Standard-Wochenplan (`field_slots`) + tagesgenaue Ausnahmen (`field_exceptions`) + Heimspiele aus `events` mit `field_id` | Entspricht der bisherigen Excel-Logik; Spiele werden nur einmal gepflegt | Ein Eintrag pro Tag und Platz: unpflegbar, jede Woche neu |
| Belegung eines Tages wird im Frontend aus den drei Quellen berechnet (reine Funktion `computeOccupancy` in `src/features/fields/occupancy.ts`) | Gut testbar (Vitest), keine komplexe DB-Logik | Postgres-View: schwer testbar, Zeitzonen-Fallen |
| Termine (`events`) gehören zu genau einer Mannschaft; wiederkehrende Trainings werden als einzelne Termine erzeugt (Generator im Frontend) | Anwesenheit hängt immer an einem konkreten Termin; Absagen = einzelnen Termin löschen | Wiederholungsregeln (RRULE) in der DB: Ausnahmen kompliziert |
| Inhalte (Philosophie, Übungsbeschreibungen) als Markdown in der DB, gerendert mit `react-markdown` | Admin kann ohne Entwickler pflegen; sicher (kein rohes HTML, `skipHtml`) | Inhalte als Dateien im Repo: jede Änderung braucht einen Entwickler |
| Server-State mit TanStack Query, kein globaler Store | Caching, Neuladen, Offline-Persistenz (Phase 5) eingebaut | Redux/Zustand: unnötig für diese Größe |
| Hosting Cloudflare Pages | Gratis auch für private Repos, EU-Edge, SPA-Fallback automatisch | GitHub Pages: privat nur kostenpflichtig; Vercel/Netlify: ebenfalls möglich, kein Vorteil |
| Ordnerstruktur nach Features: `src/features/<feature>/` | Neue Module (später z. B. Spieler-Zugang) fügen sich ohne Umbau ein | Ordner nach Typ (`components/`, `hooks/`): wird bei vielen Modulen unübersichtlich |

## 5. Risiken & Rollback

| Risiko | Wahrscheinlichkeit | Auswirkung | Gegenmaßnahme / Rollback |
|---|---|---|---|
| RLS-Lücke: Trainer kann fremde Anwesenheit ändern oder Nicht-Angemeldete lesen Daten | mittel | hoch (Kinderdaten) | pgTAP-Tests für jede Policy (Pflicht in AP-1.3, 2.1, 3.1, 4.1); Review-APs prüfen RLS explizit |
| Gratis-Projekt wird nach 7 Tagen Inaktivität pausiert (z. B. Sommerpause) | hoch | mittel (App offline bis Reaktivierung) | In DOKUMENTATION.md Abschnitt 7 beschreiben, wie man reaktiviert; Upgrade auf Pro (ca. 25 USD/Monat) als Option |
| Datenverlust in Produktion | gering | hoch | Gratis-Stufe hat keine Backups: AP-1.7 richtet eine wöchentliche GitHub Action ein, die einen `pg_dump` als verschlüsseltes Artefakt ablegt (siehe AP-1.7); vor jeder Migration in Produktion manueller Dump |
| Fehlerhafte Migration in Produktion | mittel | hoch | Migrationen erst lokal/dev testen; Produktion nur über `supabase db push` aus der CI nach Merge in `main`; Rollback per neuer Gegen-Migration + Dump |
| Excel-Import liest unordentliche Tabellen falsch | hoch | mittel | Import-Skripte haben einen Trockenlauf (`--dry-run`), der eine Vorschau ausgibt; Import nur in leere Saison |
| Echte Personendaten landen versehentlich im Repo | mittel | hoch | `data/` und `*.xlsx` in `.gitignore`; Review-APs prüfen `git ls-files` auf `.xlsx`/`.csv` |
| Inhalte (Philosophie, Übungen) kommen später als geplant | hoch | gering | Phase 4 baut Struktur mit Beispieldaten; Import-AP 4.6 ist bis zur Lieferung blockiert, alles andere läuft |

**Generelle Rollback-Strategie:** Git-Branch pro Phase; `main` enthält nur
geprüfte Phasen. Frontend-Rollback: in Cloudflare Pages die vorherige
Bereitstellung aktivieren. Datenbank-Rollback: Gegen-Migration schreiben
oder letzten Dump einspielen.

## 6. Phasenübersicht

Jede Phase endet mit `AP-<N>.rev` (unabhängiges Review) und `AP-<N>.doc` (Dokumentation) – in dieser Reihenfolge nach den Implementierungs-APs.

| Phase | Ziel | Lauffähiger Endzustand | APs |
|---|---|---|---|
| 1 | Fundament | Eingeladene Trainer melden sich an, sehen ihre Mannschaft(en) und pflegen deren Spielerliste; Admin lädt Trainer ein und verwaltet Mannschaften; App ist online und installierbar | AP-1.1 … AP-1.8, AP-1.rev, AP-1.doc |
| 2 | Anwesenheit | Trainer legen Termine und Trainingsserien (mit Start- und Enddatum) an, bearbeiten und löschen sie, erfassen Anwesenheit am Handy (Spieler, darunter Co-Trainer und Betreuer), sehen Auswertungen; andere Mannschaften nur lesend; Notizen je Spieler; Excel-Export; Spielerlisten-Import nur für Admins | AP-2.1 … AP-2.7, AP-2.rev, AP-2.doc |
| 3 | Feldeinteilung | Raster der 6 Plätze im 15-Minuten-Takt wie in der Excel-Vorlage; Admin bucht, teilt und gibt frei; Trainer buchen freigegebene Kästchen und löschen eigene; Termine zeigen ihren Platz | AP-3.1 … AP-3.7, AP-3.rev, AP-3.doc |
| 3b | Planungsassistent | Admin legt bespielbare Plätze, Spiele (mit Kabinen), Trainingszeiten fest; App verteilt Trainings fair nach Prioritäten; Busplanung | AP-3b.1 … AP-3b.5, AP-3b.rev, AP-3b.doc |
| 4 | Trainingsphilosophie & -inhalte | Philosophie lesbar; Übungen nach Kategorien mit Suche, Filter, Medien und Favoriten; Admin pflegt Inhalte | AP-4.1 … AP-4.6, AP-4.rev, AP-4.doc |
| 5 | Feinschliff & Einführung | Offline-Lesen, Installationshinweise, Datenschutzseite, Pilottest-Checkliste abgearbeitet | AP-5.1 … AP-5.4, AP-5.rev, AP-5.doc |

## 7. Arbeitspakete

### Phase 1: Fundament

Branch: `phase-1-fundament`

### AP-1.1: Projektgerüst und Werkzeuge

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** keine

**Ziel & Kontext:**
Das Repository https://github.com/HannesFroetscher/vereinsapp enthält bisher
nur `README.md` und `PLAN.md`. Dieses AP legt das lauffähige Frontend-Gerüst
mit allen Werkzeugen an, auf dem alle weiteren APs aufbauen. Noch keine
Fachlogik, kein Supabase.

**Betroffene Dateien:**
- `package.json`, `package-lock.json` (neu)
- `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json` (neu)
- `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css` (neu)
- `eslint.config.js`, `.prettierrc` (neu)
- `vitest.config.ts`, `src/test/setup.ts`, `src/App.test.tsx` (neu)
- `.gitignore`, `.nvmrc`, `.editorconfig` (neu)
- `README.md` (ändern)
- `reference_file_map.md` (neu)

**Vorgehen:**
1. Branch `phase-1-fundament` von `main` anlegen.
2. Vite-Projekt mit Template `react-ts` im Repo-Root erzeugen (vorhandene
   `README.md` und `PLAN.md` nicht überschreiben).
3. Tailwind CSS 4 über `@tailwindcss/vite` einbinden; `src/index.css`
   enthält `@import "tailwindcss";`.
4. ESLint (Flat Config, `typescript-eslint`, `eslint-plugin-react-hooks`)
   und Prettier einrichten.
5. Vitest mit `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`
   einrichten; `src/test/setup.ts` importiert `@testing-library/jest-dom/vitest`.
6. npm-Skripte: `dev`, `build` (`tsc -b && vite build`), `preview`, `lint`,
   `typecheck` (`tsc -b --noEmit`), `test` (`vitest run`), `test:watch`,
   `format`.
7. `.gitignore`: Node-Standard plus `.env`, `.env.*` (außer `.env.example`),
   `data/`, `*.xlsx`, `*.xls`, `*.csv`, `supabase/.temp/`, `dist/`.
8. `.nvmrc` mit `22`.
9. `src/App.tsx` zeigt vorerst eine Überschrift „Vereinsapp" in `<h1>`.
10. Test `src/App.test.tsx`: rendert `<App />` und erwartet die Überschrift.
11. `README.md`: Kurzbeschreibung, Voraussetzungen (Node 22), Befehle.
12. `reference_file_map.md` nach folgendem Format anlegen und alle neuen
    Dateien eintragen:
    `| Datei | Zweck | Wichtige Funktionen/Inhalte | Hängt ab von |`.
    Generierte Ordner (`node_modules/`, `dist/`) als eine Sammelzeile.

**Akzeptanzkriterien:**
- [ ] `npm ci && npm run lint && npm run typecheck && npm test && npm run build` laufen ohne Fehler.
- [ ] `npm run dev` zeigt im Browser „Vereinsapp"; Konsole ohne Errors.
- [ ] Eine Tailwind-Klasse (z. B. `text-2xl` an der Überschrift) wirkt sichtbar.
- [ ] `git check-ignore data/test.xlsx .env` meldet beide Pfade als ignoriert.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Smoke-Test: `npm run build` erzeugt `dist/index.html`.
- Vitest: `src/App.test.tsx` grün.

**Übergabenotiz:**
Erledigt am 2026-12-19. Abweichungen vom Plan: Aktuelle stabile Versionen
sind Vite 8, React 19.3, TypeScript 7, Vitest 5, Tailwind 4.3. Als Linter
wird **oxlint** statt ESLint verwendet (Standard des aktuellen
Vite-Templates, unterstützt TypeScript 7; Regeln in `.oxlintrc.json`,
inkl. `react/rules-of-hooks`); `npm run lint` läuft mit `--deny-warnings`.
`strict: true` in beiden tsconfig-Dateien ergänzt. `typecheck` = `tsc -b`
(Projekte haben bereits `noEmit`). Farbvariable heißt in Tailwind 4
`--color-primary` im `@theme`-Block (Klasse `text-primary`, `bg-primary`).
Vitest-Globals sind aktiv (`describe`, `it`, `expect` ohne Import).

---

### AP-1.2: Supabase-Projekte und Client-Anbindung (Nutzer-Schritt)

**Status:** ☑ erledigt
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** AP-1.1

**Ziel & Kontext:**
Die App nutzt Supabase. Es braucht zwei gehostete Projekte – `vereinsapp`
(Produktion) und `vereinsapp-dev` (Entwicklung/Tests) – beide in Region
Frankfurt, sowie die lokale Supabase-CLI-Konfiguration im Repo und einen
typisierten Client im Frontend. Konten anlegen kann nur der Nutzer.

**Betroffene Dateien:**
- `supabase/config.toml` (neu, via `npx supabase init`)
- `.env.example` (neu)
- `src/lib/supabase.ts` (neu)
- `src/lib/database.types.ts` (neu, generiert)
- `package.json` (ändern: Abhängigkeit `@supabase/supabase-js`, devDependency `supabase`, Skript `db:types`)
- `README.md`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Nutzer-Anleitung in die Übergabenotiz schreiben: Konto auf
   supabase.com anlegen; zwei Projekte `vereinsapp` und `vereinsapp-dev`
   in Region „Central EU (Frankfurt)" erstellen; je Projekt unter
   *Authentication → Sign In / Providers* „Allow new users to sign up"
   deaktivieren und „Confirm email" aktiviert lassen; Projekt-URL und
   Anon-Key beider Projekte sowie die Project-Refs dem Agenten mitteilen
   (NICHT den Service-Role-Key in den Chat kopieren).
2. `npx supabase init` ausführen; in `supabase/config.toml` unter `[auth]`
   `enable_signup = false` setzen, `site_url = "http://localhost:5173"`.
3. `.env.example` mit `VITE_SUPABASE_URL=` und `VITE_SUPABASE_ANON_KEY=`.
4. `src/lib/supabase.ts`: exportiert `supabase` =
   `createClient<Database>(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)`;
   wirft beim Laden einen klaren Fehler, wenn eine der Variablen fehlt.
5. Skript `db:types`: `supabase gen types typescript --local > src/lib/database.types.ts`
   (vorerst leeres Schema generieren und committen).

**Akzeptanzkriterien:**
- [ ] `npx supabase start` startet lokal ohne Fehler (oder Docker-Hinweis gemäß Abschnitt 3 dokumentiert).
- [ ] Mit `.env.local` aus den Dev-Werten startet `npm run dev` ohne Fehler; ohne `.env.local` erscheint die klare Fehlermeldung.
- [ ] Kein Schlüssel ist committet (`git grep -n "eyJ"` liefert nichts).
- [ ] Datei-Map aktualisiert.

**Tests:**
- Smoke-Test: `npm run build` mit gesetzten Variablen erfolgreich.
- Nutzer-Bestätigung, dass Signup in beiden Projekten deaktiviert ist.

**Übergabenotiz:**
Nachtrag 2026-12-19: Nutzer hat beide Projekte angelegt. Produktion
`vereinsapp` = Ref `rjulkgxjxjzzqnbpucyi`, Entwicklung `vereinsapp-dev` =
Ref `wbivpvhudmsiiphwutjy`. Öffentliche Werte (URL, Publishable Key
`sb_publishable_…`) stehen in `.env.production` (committet, ist für das
Bundle gedacht) und `.env.development.example`.
Stand 2026-12-19, lokaler Teil erledigt, Konten fehlen noch. Die aktuelle
Supabase CLI (3.7) erzeugt `supabase/config.jsonc` statt `config.toml`;
dort `auth.enable_signup = false`, `site_url = http://localhost:5173`,
Redirects `http://localhost:5173/**`. Lokale Instanz läuft mit
`npx supabase start` (Docker; in der Cloud-Umgebung muss ggf. vorher
`dockerd` gestartet werden). `.env.local` lässt sich aus
`npx supabase status -o env` erzeugen (API_URL, ANON_KEY).
`src/lib/env.ts` enthält `readSupabaseEnv()` mit verständlicher
Fehlermeldung, `src/lib/supabase.ts` exportiert `supabase`.
Zusätzliche npm-Skripte: `db:types`, `db:test`, `db:reset`.
**Wartet auf Nutzer:** Supabase-Konto mit Projekten `vereinsapp` und
`vereinsapp-dev` (Frankfurt), Signup deaktiviert; URL und anon key beider
Projekte. Die Anleitung wurde dem Nutzer am 2026-12-19 geschickt.

---

### AP-1.3: Datenmodell Basis mit Rechten (RLS)

**Status:** ☑ erledigt
**Umfang:** L
**Modell:** opus
**Abhängigkeiten:** AP-1.2

**Ziel & Kontext:**
Grundtabellen für Saisonen, Mannschaften, Trainerprofile, Trainer-
Zuordnungen und Spieler inklusive Row Level Security. Kernregel der App:
Jeder angemeldete Trainer darf alles LESEN; SCHREIBEN darf er nur Daten
der Mannschaften, denen er in `team_trainers` zugeordnet ist; Admins
dürfen alles. Nicht angemeldete Nutzer sehen nichts.

**Betroffene Dateien:**
- `supabase/migrations/<timestamp>_base_schema.sql` (neu)
- `supabase/tests/001_base_rls.test.sql` (neu)
- `supabase/seed.sql` (neu)
- `src/lib/database.types.ts` (neu generieren)
- `reference_file_map.md` (ändern)

**Vorgehen (TDD):**
1. Zuerst `supabase/tests/001_base_rls.test.sql` mit pgTAP schreiben
   (Testfälle unten), `npx supabase test db` → rot bestätigen, committen.
2. Migration anlegen mit:
   - Enum `app_role` = (`'trainer'`, `'admin'`).
   - `seasons(id uuid pk default gen_random_uuid(), name text not null unique, starts_on date not null, ends_on date not null, is_current boolean not null default false)`;
     partieller Unique-Index: höchstens eine Zeile mit `is_current = true`.
   - `teams(id uuid pk, season_id uuid not null references seasons on delete cascade, name text not null, sort_order int not null default 0, unique(season_id, name))`.
   - `profiles(id uuid pk references auth.users on delete cascade, full_name text not null default '', role app_role not null default 'trainer', created_at timestamptz not null default now())`.
   - Trigger `on_auth_user_created` auf `auth.users` (after insert), der eine
     `profiles`-Zeile anlegt (`full_name` aus `raw_user_meta_data->>'full_name'`).
   - `team_trainers(team_id uuid references teams on delete cascade, profile_id uuid references profiles on delete cascade, primary key(team_id, profile_id))`.
   - `players(id uuid pk, team_id uuid not null references teams on delete cascade, first_name text not null, last_name text not null, birth_date date, captain_role text check (captain_role in ('C','VC')), is_active boolean not null default true, created_at timestamptz not null default now())`.
   - Funktionen (`security definer`, `stable`, `set search_path = ''`):
     `public.is_admin() returns boolean` (Profil von `auth.uid()` hat Rolle admin);
     `public.is_trainer_of(p_team_id uuid) returns boolean` (Zeile in
     `team_trainers` für `auth.uid()` oder `is_admin()`).
   - RLS auf allen fünf Tabellen aktivieren. Policies:
     - SELECT auf allen Tabellen: `to authenticated using (true)`.
     - `seasons`, `teams`, `team_trainers`: INSERT/UPDATE/DELETE nur `is_admin()`.
     - `profiles`: UPDATE der eigenen Zeile nur Spalte `full_name`
       (Rollenänderung nur durch Admin; per Trigger verhindern, dass ein
       Nicht-Admin `role` ändert); Admin darf alles.
     - `players`: INSERT/UPDATE/DELETE nur `is_trainer_of(team_id)`.
   - Kein Zugriff für Rolle `anon` (keine Policy für anon).
3. `supabase/seed.sql`: eine Saison „2026/27" (aktuell), drei Mannschaften
   (U11, U13, Erste M.), zwei Test-Trainer und ein Test-Admin in
   `auth.users` (feste UUIDs, Passwort `test1234`, E-Mails
   `trainer1@example.test`, `trainer2@example.test`, `admin@example.test`),
   Trainer 1 → U11, Trainer 2 → U13, je 5 erfundene Spieler.
4. `npm run db:types` ausführen, Typen committen.

**Testfälle (pgTAP, je mit `set local role authenticated` und gesetztem `request.jwt.claims`):**
- anon: `select count(*) from players` → 0 Zeilen bzw. Fehler; kein Insert möglich.
- Trainer 1 liest Spieler von U13 → erlaubt (> 0 Zeilen).
- Trainer 1 fügt Spieler in U11 ein → erfolgreich.
- Trainer 1 fügt Spieler in U13 ein → schlägt fehl (RLS-Verletzung).
- Trainer 1 ändert Spieler von U13 → 0 betroffene Zeilen.
- Trainer 1 setzt eigene `profiles.role` auf admin → schlägt fehl.
- Trainer 1 legt Mannschaft an → schlägt fehl.
- Admin legt Mannschaft an und ändert Spieler von U13 → erfolgreich.
- Neuer `auth.users`-Eintrag erzeugt automatisch `profiles`-Zeile mit Rolle trainer.

**Akzeptanzkriterien:**
- [ ] Alle pgTAP-Tests grün (`npx supabase test db`).
- [ ] `npx supabase db reset` läuft durch (Migration + Seed).
- [ ] Alle Tabellen haben RLS aktiviert (`select relname from pg_class where relrowsecurity = false and relnamespace = 'public'::regnamespace and relkind = 'r'` liefert keine der fünf Tabellen).
- [ ] Datei-Map aktualisiert.

**Tests:**
- Siehe Testfälle; zusätzlich `npm run typecheck` mit neuen Typen.

**Übergabenotiz:**
Erledigt am 2026-12-19 (TDD: rote Tests in eigenem Commit). Migration
`supabase/migrations/20261219160000_base_schema.sql`. Zusätzlich zum Plan:
Unique-Index `players_one_captain_role` (höchstens ein C und ein VC je
Mannschaft, Fehlercode 23505), Check `ends_on > starts_on`. Rollenschutz
per Trigger `profiles_protect_role` (Fehlercode 42501), greift nur für
`anon`/`authenticated`, damit Edge Functions mit service_role Rollen
setzen dürfen. `is_admin()`/`is_trainer_of()` sind für `anon` nicht
ausführbar. Seed-Logins: `trainer1@example.test` (U11),
`trainer2@example.test` (U13), `admin@example.test`, Passwort `test1234`;
Login per Auth-API lokal geprüft. Die pgTAP-Tests legen eigene Testdaten
an und hängen nicht vom Seed ab. 21 Tests grün.

---

### AP-1.4: Anmeldung, Passwort setzen und Sitzung

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** AP-1.3

**Ziel & Kontext:**
Trainer melden sich mit E-Mail und Passwort an. Eingeladene Trainer kommen
über den Einladungslink (Supabase sendet ihn, AP-1.6) auf eine Seite zum
Passwort-Setzen. Alle Seiten außer Login/Passwort sind nur angemeldet
erreichbar.

**Betroffene Dateien:**
- `src/features/auth/AuthProvider.tsx` (neu) – Context mit `session`, `profile`, `isAdmin`, `signOut()`
- `src/features/auth/useAuth.ts` (neu)
- `src/features/auth/LoginPage.tsx` (neu)
- `src/features/auth/SetPasswordPage.tsx` (neu) – auch für „Passwort vergessen"
- `src/features/auth/ForgotPasswordPage.tsx` (neu)
- `src/features/auth/RequireAuth.tsx` (neu) – Route-Wächter, optional `adminOnly`
- `src/router.tsx` (neu), `src/main.tsx` (ändern), `src/App.tsx` (ändern oder löschen)
- `src/features/auth/*.test.tsx` (neu)
- `reference_file_map.md` (ändern)

**Vorgehen:**
1. `AuthProvider` hört auf `supabase.auth.onAuthStateChange`, lädt nach
   Anmeldung das eigene Profil aus `profiles`.
2. Routen: `/login`, `/passwort-vergessen`, `/passwort-setzen` öffentlich;
   alle anderen hinter `RequireAuth`. Nicht angemeldet → Weiterleitung auf
   `/login?weiter=<ursprünglicher Pfad>`.
3. Login-Formular: E-Mail, Passwort, Button „Anmelden"; Fehlermeldung
   „E-Mail oder Passwort falsch." bei Fehlschlag (keine technische Meldung).
4. Passwort vergessen: `supabase.auth.resetPasswordForEmail(email, { redirectTo: <origin>/passwort-setzen })`;
   immer dieselbe Erfolgsmeldung anzeigen (kein Hinweis, ob die E-Mail existiert).
5. Passwort setzen: zwei Felder, mindestens 10 Zeichen, gleich;
   `supabase.auth.updateUser({ password })`; danach Weiterleitung auf `/`.
6. Abmelden-Funktion im Context.

**Akzeptanzkriterien:**
- [ ] Klickpfad: `/` ohne Anmeldung → Weiterleitung auf `/login`.
- [ ] Klickpfad: Anmeldung mit `trainer1@example.test` / `test1234` (lokal, Seed) → Weiterleitung auf `/`, Profilname sichtbar.
- [ ] Falsches Passwort → Meldung „E-Mail oder Passwort falsch."
- [ ] Nach Abmelden ist `/` nicht mehr erreichbar.
- [ ] `RequireAuth adminOnly` leitet Trainer 1 auf `/` um, Admin sieht die Seite.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest: `RequireAuth` mit gemocktem Context (nicht angemeldet → Redirect; Trainer + adminOnly → Redirect; Admin → Inhalt).
- Vitest: Passwort-Validierung (zu kurz, ungleich, gültig).
- Manuell: Klickpfade oben bei 390 px und 1280 px.

**Übergabenotiz:**
Erledigt am 2026-12-19. Dateien wie geplant, zusätzlich:
`src/features/auth/AuthContext.ts` (Context + Typen `AuthState`, `Profile`),
`AuthCard.tsx` (Rahmen und Klassen für Login-Seiten),
`passwordRules.ts` (`validateNewPassword()`, `safeRedirectTarget()` gegen
offene Weiterleitungen), `src/pages/HomePlaceholder.tsx` (vorläufige
Startseite, wird in AP-1.8 ersetzt), Test-Helfer
`src/test/renderWithAuth.tsx` (`fakeAuth(user)`, `renderRoutes(routes, user, path)`).
`useAuth()` liefert `{ state, isAdmin, signOut, reloadProfile }`;
`state.status` ist `loading | signedOut | signedIn`. `App.tsx` enthält
QueryClientProvider, AuthProvider und RouterProvider; Routen in
`src/router.tsx` (`routes`, `createAppRouter()`). React Router ist in
Version 8 aktuell (API wie geplant). Vitest: 12 Tests grün.
Manuelle Klickpfade im Browser konnten in der Cloud-Umgebung nicht
ausgeführt werden (kein Browser verfügbar); Anmeldung gegen die lokale
Auth-API wurde per HTTP geprüft. Klickpfade im Pilottest (AP-5.4) bzw.
nach dem ersten Deployment nachholen.

---

### AP-1.5: App-Rahmen, Navigation und PWA

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-1.4

**Ziel & Kontext:**
Einheitlicher Rahmen für alle Seiten und Installierbarkeit als App.
Navigation mit fünf Bereichen: „Start" (`/`), „Anwesenheit"
(`/anwesenheit`), „Felder" (`/felder`), „Training" (`/training`),
„Mehr" (`/mehr`; enthält Profil, Abmelden, für Admins „Verwaltung"
`/admin`). Noch nicht gebaute Bereiche zeigen „Kommt bald".

**Betroffene Dateien:**
- `src/components/layout/AppLayout.tsx` (neu)
- `src/components/layout/BottomNav.tsx`, `src/components/layout/SideNav.tsx` (neu)
- `src/components/ui/` (neu: `Button.tsx`, `Card.tsx`, `PageHeader.tsx`, `EmptyState.tsx`, `Spinner.tsx`)
- `src/pages/ComingSoonPage.tsx`, `src/pages/MorePage.tsx` (neu)
- `src/router.tsx` (ändern)
- `vite.config.ts` (ändern: `vite-plugin-pwa`)
- `public/icons/` (neu: Platzhalter-Icons 192, 512, maskable 512, apple-touch-icon 180)
- `reference_file_map.md` (ändern)

**Vorgehen:**
1. `AppLayout`: unter 768 px Navigation unten fixiert (`BottomNav`), ab
   768 px links (`SideNav`). Aktiver Bereich hervorgehoben.
2. Basis-UI-Komponenten mit Tailwind, Vereinsfarben als CSS-Variablen in
   `src/index.css` (`--color-primary`, Platzhalter `#1d4ed8`, später
   anpassbar).
3. `vite-plugin-pwa` mit `registerType: 'autoUpdate'`, Manifest:
   `name: "Vereinsapp"`, `short_name: "Verein"`, `lang: "de"`,
   `display: "standalone"`, `start_url: "/"`, Icons aus `public/icons/`.
   Workbox: nur App-Shell vorcachen; Supabase-Anfragen NICHT cachen
   (Offline kommt in AP-5.1).
4. `MorePage`: Name, E-Mail, Button „Abmelden", Link „Verwaltung" nur für Admin.

**Akzeptanzkriterien:**
- [ ] Bei 390 px Navigation unten, bei 1280 px links; alle fünf Bereiche erreichbar.
- [ ] Chrome DevTools → Application → Manifest ohne Fehler; „Installieren" wird angeboten (`npm run build && npm run preview`).
- [ ] Lighthouse (Kategorie PWA bzw. „Installable") ohne Fehler.
- [ ] „Verwaltung" ist für Trainer 1 unsichtbar, für Admin sichtbar.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest: `BottomNav` rendert fünf Links mit korrekten Zielen.
- Manuell: Klickpfade oben, Konsole ohne Errors.

**Übergabenotiz:**
Erledigt am 2026-12-19. Navigation zentral in
`src/components/layout/navItems.tsx` (`navItems`, Inline-SVG-Icons).
Zusätzliche UI-Komponente `src/components/ui/Page.tsx` (Inhaltsbereich).
`Button` hat Varianten `primary | secondary | danger | ghost`.
Icons werden per Python/Pillow erzeugt (Platzhalter in Vereinsblau,
`public/icons/`), später durch das Vereinswappen ersetzen. Build teilt
`supabase` und `react` in eigene Chunks (`manualChunks` in
`vite.config.ts`). Service Worker: `generateSW`, nur App-Hülle;
`navigateFallback` auf `/index.html`. Admin-Bereich `/admin/*` ist
bereits mit `RequireAuth adminOnly` geschützt (Inhalt folgt in AP-1.6).
Unbekannte Pfade zeigen „Seite nicht gefunden". Lighthouse- und
Installationsprüfung im Browser waren in der Cloud-Umgebung nicht
möglich; das Manifest wird gebaut (`dist/manifest.webmanifest`) und ist
nach dem ersten Deployment (AP-1.7) im Browser zu prüfen.

---

### AP-1.6: Verwaltung: Trainer einladen, Saison und Mannschaften

**Status:** ☑ erledigt
**Umfang:** L
**Modell:** opus
**Abhängigkeiten:** AP-1.5

**Ziel & Kontext:**
Der Admin braucht eine Oberfläche, um Saisonen und Mannschaften anzulegen,
Trainer per E-Mail einzuladen und Trainern Mannschaften zuzuordnen. Weil
Einladungen den Service-Role-Key brauchen, läuft das Einladen über eine
Supabase Edge Function, die selbst prüft, dass der Aufrufer Admin ist.

**Betroffene Dateien:**
- `supabase/functions/invite-trainer/index.ts` (neu)
- `src/features/admin/AdminPage.tsx` (neu) – Übersicht mit Links
- `src/features/admin/SeasonsAdmin.tsx`, `TeamsAdmin.tsx`, `TrainersAdmin.tsx` (neu)
- `src/features/admin/api.ts` (neu) – Query-/Mutations-Hooks
- `src/router.tsx` (ändern: `/admin/*` mit `adminOnly`)
- `reference_file_map.md` (ändern)

**Vorgehen:**
1. Edge Function `invite-trainer` (POST, JSON `{ email: string, full_name: string, team_ids: string[], role?: 'trainer' | 'admin' }`):
   - JWT des Aufrufers aus dem `Authorization`-Header mit einem Client
     prüfen, der den Anon-Key und diesen Header nutzt; `profiles.role`
     des Aufrufers muss `admin` sein, sonst HTTP 403.
   - Eingaben validieren (E-Mail-Format, `full_name` nicht leer, max. 100 Zeichen).
   - Mit Service-Role-Client `auth.admin.inviteUserByEmail(email, { data: { full_name }, redirectTo: <SITE_URL>/passwort-setzen })`.
   - Danach `profiles.role` setzen und `team_trainers`-Zeilen anlegen.
   - Antwort `{ user_id }`, Fehler als `{ error: string }` mit passendem Status.
   - Service-Role-Key nur aus `Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')`.
2. `SeasonsAdmin`: Saisonen anlegen/bearbeiten, eine als aktuell markieren.
3. `TeamsAdmin`: Mannschaften der aktuellen Saison anlegen, umbenennen,
   sortieren, löschen (mit Bestätigung „Alle Spieler und Termine dieser
   Mannschaft werden gelöscht").
4. `TrainersAdmin`: Liste aller Profile mit Rolle und Mannschaften;
   Formular „Trainer einladen" (ruft `supabase.functions.invoke('invite-trainer', …)`);
   Zuordnung Trainer ↔ Mannschaften per Checkboxen ändern; Rolle ändern.

**Akzeptanzkriterien:**
- [ ] Aufruf der Function ohne Anmeldung → 401; als Trainer 1 → 403; als Admin mit gültigen Daten → 200 und Einladungsmail in Inbucket/Mailpit der lokalen Instanz (`http://localhost:54324`).
- [ ] Eingeladener Nutzer setzt über den Link ein Passwort und sieht danach seine zugeordnete Mannschaft (nach AP-1.8) bzw. ist angemeldet.
- [ ] Trainer 1 kann `/admin` nicht öffnen und per direktem DB-Aufruf keine `team_trainers`-Zeile anlegen (durch RLS aus AP-1.3 abgedeckt; im Klickpfad prüfen).
- [ ] Im Function-Code und im Frontend-Bundle kommt kein Service-Role-Key vor (`grep -r service_role dist/` leer).
- [ ] Datei-Map aktualisiert.

**Tests:**
- Deno-Test `supabase/functions/invite-trainer/index.test.ts` für die Eingabevalidierung (gültig, leere E-Mail, ungültige E-Mail, zu langer Name).
- Manuell: Klickpfade oben mit `npx supabase functions serve`.

**Übergabenotiz:**
Erledigt am 2026-12-19. Abweichung: Die Edge Function
`supabase/functions/invite-trainer/index.ts` nutzt **kein** `supabase-js`,
sondern spricht Auth- und REST-API direkt per `fetch` an (keine externen
Abhängigkeiten, lädt auch in Umgebungen ohne npm-Zugriff). Die
Eingabeprüfung steckt in `validate.ts` (`validateInvite(body)`), getestet
mit Vitest statt Deno-Test (`validate.test.ts`, 6 Tests; Vitest schließt
`supabase/functions/**/*.test.ts` ein). Ablauf: Aufrufer per
`/auth/v1/user` prüfen → `rpc/is_admin` mit dessen Token → Eingaben →
`/auth/v1/invite?redirect_to=<origin>/passwort-setzen` mit Service-Key →
Profil `role`/`full_name` setzen → `team_trainers` (idempotent). Erneute
Einladung einer noch nicht bestätigten E-Mail verschickt die Mail neu
(200); bestätigte Konten → 409. Lokal geprüft: ohne Token 401, Trainer
403, ungültige Daten 400, Admin 200 + Mail in Mailpit, Zuordnung korrekt.
Lokal muss `npx supabase functions serve` laufen.
Frontend: `src/features/admin/api.ts` (Hooks `useSeasons`,
`useSaveSeason`, `useSetCurrentSeason`, `useTeamsOfSeason`, `useSaveTeam`,
`useDeleteTeam`, `useTrainers`, `useInviteTrainer`, `useSetTrainerTeams`,
`useSetRole`), Seiten unter `/admin`, `/admin/trainer`,
`/admin/mannschaften`, `/admin/saisonen`. Formular-Bausteine in
`src/components/ui/form.tsx` (`inputClass`, `Field`, `ErrorText`).
Eigene Rolle kann ein Admin nicht ändern (Auswahl gesperrt).
`dist/` enthält keinen Service-Key (grep geprüft).

---

### AP-1.7: CI, Deployment und Datensicherung (Nutzer-Schritt)

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-1.1, AP-1.2 (kann parallel zu AP-1.3 bis AP-1.6 laufen, berührt nur `.github/` und Doku)

**Ziel & Kontext:**
Jeder Push wird automatisch geprüft. Ein Push auf `main` veröffentlicht
das Frontend auf Cloudflare Pages und spielt neue Migrationen und Edge
Functions ins Produktivprojekt `vereinsapp` ein. Eine wöchentliche
Sicherung der Produktivdatenbank wird erstellt.

**Betroffene Dateien:**
- `.github/workflows/ci.yml` (neu) – bei Push/PR: `npm ci`, lint, typecheck, test, build
- `.github/workflows/deploy.yml` (neu) – bei Push auf `main`
- `.github/workflows/backup.yml` (neu) – wöchentlich (Sonntag 03:00 UTC) + manuell
- `README.md`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. `ci.yml` mit Node aus `.nvmrc`, npm-Cache.
2. `deploy.yml`: Job 1 `supabase db push` und `supabase functions deploy`
   gegen das Projekt aus `SUPABASE_PROJECT_REF` (Secrets:
   `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`);
   Job 2 (nach Job 1) Build mit `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`
   aus Repository-Variablen und Deployment über
   `cloudflare/wrangler-action` (`pages deploy dist --project-name=vereinsapp`;
   Secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).
3. `backup.yml`: `supabase db dump --linked` (Schema und Daten getrennt),
   Ergebnis mit `gpg --symmetric` und Secret `BACKUP_PASSPHRASE`
   verschlüsseln, als Workflow-Artefakt mit 30 Tagen Aufbewahrung ablegen.
4. Nutzer-Anleitung in die Übergabenotiz: Cloudflare-Konto anlegen,
   Pages-Projekt `vereinsapp` (Direct Upload) erstellen, API-Token mit
   Recht „Cloudflare Pages: Edit" erzeugen; alle oben genannten Secrets
   und Variablen in GitHub unter *Settings → Secrets and variables →
   Actions* eintragen; in Supabase (Produktion) unter *Authentication →
   URL Configuration* die Site-URL `https://vereinsapp.pages.dev` und
   Redirect-URL `https://vereinsapp.pages.dev/**` eintragen.

**Akzeptanzkriterien:**
- [ ] CI läuft auf dem Phasen-Branch grün.
- [ ] Nach Nutzer-Schritten: manueller Lauf von `deploy.yml` veröffentlicht die App unter `https://vereinsapp.pages.dev`; Direktaufruf von `/felder` lädt die App (SPA-Fallback).
- [ ] Manueller Lauf von `backup.yml` erzeugt ein verschlüsseltes Artefakt.
- [ ] Keine Secrets im Repo oder in Logs (Workflow-Logs stichprobenartig prüfen).
- [ ] Datei-Map aktualisiert.

**Tests:**
- Smoke-Test: Produktions-URL öffnen, Login-Seite erscheint.

**Übergabenotiz:**
Nachtrag: Der Name `vereinsapp.pages.dev` war vergeben; Cloudflare hat
`https://vereinsapp-1sq.pages.dev` zugeteilt. Diese Adresse steht in
`deploy.yml` (`SITE_URL`), `db-dev.yml` und `DOKUMENTATION.md`. Erstes
Produktiv-Deployment am 2026-12-19 erfolgreich (2 Migrationen,
Function `invite-trainer`, 15 Dateien auf Pages).
Erledigt am 2026-12-19. Workflows: `ci.yml` (Secret-Scan der
`.env*`-Dateien, lint, typecheck, test, build; Job `database` mit pgTAP
in einer frischen Supabase-Instanz), `deploy.yml` (ruft `ci.yml` als
Vorbedingung auf, dann Migrationen + Functions + Auth-Einstellungen nach
Produktion, dann Build und Cloudflare Pages; legt das Pages-Projekt beim
ersten Lauf an), `db-dev.yml` (bei Pushes auf `phase-*` mit Änderungen in
`supabase/` und manuell: Dev-Projekt aktualisieren), `backup.yml`
(wöchentlich, gpg-verschlüsselt, 30 Tage). Auth-Einstellungen setzt
`scripts/ci/set-auth-config.sh` über die Management-API (Site-URL
`https://vereinsapp.pages.dev/passwort-setzen`, Redirects, Signup aus).
Abweichung: Projekt-Refs stehen direkt in den Workflows, URL/Key in
`.env.production` statt Repository-Variablen (die GitHub-API für
Variablen war aus der Agenten-Umgebung nicht erreichbar; die Werte sind
öffentlich). Aktuelle Action-Versionen: checkout/setup-node/upload-artifact
v7, supabase/setup-cli v3, wrangler-action v4. Nutzer hat am 2026-12-19
alle sechs Secrets eingetragen. Workflows lassen sich aus der
Agenten-Umgebung nicht manuell starten; sie laufen per Push.

---

### AP-1.8: Startseite „Meine Mannschaft" und Spielerliste

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-1.6

**Ziel & Kontext:**
Nach der Anmeldung sieht ein Trainer auf `/` seine Mannschaft(en) der
aktuellen Saison und kann deren Spielerliste pflegen. Andere Mannschaften
sind unter `/mannschaften` lesbar. Schreibrechte setzt die DB per RLS
(AP-1.3: `is_trainer_of(team_id)`) durch; die Oberfläche blendet
Bearbeiten-Knöpfe für fremde Mannschaften zusätzlich aus.

**Betroffene Dateien:**
- `src/features/teams/api.ts` (neu) – `useCurrentSeason()`, `useTeams()`, `useMyTeamIds()`, `usePlayers(teamId)`, Mutationen für Spieler
- `src/features/teams/HomePage.tsx` (neu)
- `src/features/teams/TeamsPage.tsx`, `TeamDetailPage.tsx` (neu) – `/mannschaften`, `/mannschaften/:teamId`
- `src/features/teams/PlayerForm.tsx` (neu)
- `src/features/teams/canEditTeam.ts` (neu) – `canEditTeam(teamId: string, myTeamIds: string[], isAdmin: boolean): boolean`
- `src/router.tsx` (ändern)
- Tests: `src/features/teams/*.test.ts(x)` (neu)
- `reference_file_map.md` (ändern)

**Vorgehen:**
1. `HomePage`: Karte pro eigener Mannschaft (Name, Anzahl aktiver Spieler,
   Link zur Detailseite). Trainer ohne Mannschaft: Hinweis „Dir ist noch
   keine Mannschaft zugeordnet. Wende dich an die Vereinsleitung."
2. `TeamDetailPage`: Spielerliste sortiert nach Nachname; C/VC-Abzeichen;
   inaktive Spieler ausgegraut am Ende. Bei Bearbeitungsrecht:
   „Spieler hinzufügen", Bearbeiten, auf inaktiv setzen (kein Löschen in
   der Oberfläche, damit Anwesenheitshistorie erhalten bleibt).
3. `PlayerForm`: Vorname, Nachname (Pflicht), Geburtsdatum (optional),
   Kapitän/Vize (Auswahl). Höchstens ein `C` und ein `VC` je Mannschaft
   (im Formular prüfen und Hinweis zeigen).

**Akzeptanzkriterien:**
- [ ] Trainer 1 sieht U11 auf der Startseite, kann einen Spieler anlegen, bearbeiten, inaktiv setzen.
- [ ] Trainer 1 öffnet U13: Liste sichtbar, keine Bearbeiten-Knöpfe.
- [ ] Admin kann in jeder Mannschaft bearbeiten.
- [ ] Datei-Map aktualisiert.

**Tests (TDD für `canEditTeam`):**
- `canEditTeam('a', ['a'], false)` → true; `canEditTeam('b', ['a'], false)` → false; `canEditTeam('b', [], true)` → true.
- Komponententest `TeamDetailPage` mit gemockten Hooks: ohne Recht keine Bearbeiten-Knöpfe.
- Manuell: Klickpfade oben bei 390 px.

**Übergabenotiz:**
Erledigt am 2026-12-19 (TDD für `canEditTeam`, rote Tests eigener
Commit). Routen `/`, `/mannschaften`, `/mannschaften/:teamId`.
`src/features/teams/api.ts`: `useCurrentSeason()`, `useTeams()` (liefert
`{ season, teams, isLoading, error }`), `useMyTeamIds()`,
`useCanEditTeam(teamId)`, `useTeam(id)`, `usePlayers(teamId)`,
`useActivePlayerCounts(teamIds)`, `useSavePlayer(teamId)`. Zusätzlich
`sortPlayers.ts` (`sortPlayers()`, `captainConflict()`), getestet.
Kapitänsregel wird im Formular geprüft und in der DB per Unique-Index
erzwungen. Inaktiv setzen entfernt eine C/VC-Markierung. Spieler werden
in der Oberfläche nie gelöscht. `src/pages/HomePlaceholder.tsx` entfernt.
Die Karte „Heute" kommt in AP-2.3. 30 Vitest-Tests grün; Schreibrechte
per RLS bereits durch pgTAP (AP-1.3) abgedeckt. Klickpfade im Browser
nach dem ersten Deployment prüfen.

---

### AP-1.rev: Unabhängiges Review Phase 1

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** AP-1.1 bis AP-1.8 (inkl. Phasen-Integrationstest)

**Ziel & Kontext:**
Unabhängige Qualitätsprüfung der Phase 1 durch einen Agenten, der an
keiner Implementierung beteiligt war. Nur lesend arbeiten (Dateien
ansehen, Tests ausführen ist erlaubt) – KEINE Datei verändern.

**Vorgehen:**
1. Für jedes Implementierungs-AP der Phase: Code gegen dessen
   Akzeptanzkriterien prüfen (Stichproben im Quelltext, nicht nur
   Übergabenotizen glauben).
2. Phasen-Endzustand prüfen (Abschnitt 6, Zeile Phase 1).
3. Scope-Check gegen Abschnitt 2 (Nicht-Ziele).
4. Sicherheits-Check: jede Tabelle hat RLS; keine Policy erlaubt `anon`;
   `security definer`-Funktionen setzen `search_path`; Edge Function prüft
   Admin-Rolle serverseitig; kein Service-Role-Key im Repo oder Bundle;
   `git ls-files | grep -Ei '\.(xlsx|xls|csv)$'` ist leer.
5. Befunde als Review-Bericht in die Übergabenotiz: je Befund
   Schweregrad (kritisch / mittel / gering), betroffenes AP, Datei
   und Fundstelle.

**Akzeptanzkriterien:**
- [ ] Jedes Implementierungs-AP der Phase wurde gegen seine Akzeptanzkriterien geprüft.
- [ ] Alle Befunde mit Schweregrad, Datei und Fundstelle dokumentiert.
- [ ] Keine Datei wurde verändert.

**Tests:**
- entfällt (Review-AP; das Ergebnis ist der Bericht).

**Übergabenotiz:**
Review am 2026-12-19 durch einen frischen Agenten (nur lesend).
Gesamturteil: keine kritischen Befunde; Sicherheits-Check bestanden (RLS
auf allen Tabellen, keine anon-Policy, search_path gesetzt, Admin-Prüfung
der Function serverseitig, kein Service-Key in Repo/Bundle, keine
xlsx/csv im Repo). Befunde (alle in AP-1.fix1 behandelt, außer Nr. 5):
1 mittel – kein beschriebener Weg zum ersten Admin in Produktion.
2 mittel – AP-1.7 offen, Auth-URL-Konfiguration für Einladungen fehlt.
3 mittel – Function mit Standard-verify_jwt; Risiko mit neuen Keys.
4 mittel – Integrationstest und Browser-Klickpfade fehlen.
5 gering – Saisonen nur anlegen, nicht bearbeiten (offen, DOKUMENTATION Abschnitt 8).
6 gering – aktuelle Saison in zwei getrennten Updates umgeschaltet.
7 gering – `mutateAsync` ohne Fehlerbehandlung (Konsolenfehler).
8 gering – `safeRedirectTarget` akzeptiert `/\host`.
9 gering – Query-Cache wird beim Abmelden nicht geleert.
10 gering – Deploy hängt nicht von grüner CI ab.
11 gering – `.env.production` freigeschaltet, Risiko für Secrets.
12 gering – Statusangaben im Plan uneinheitlich.

---

### AP-1.fix1: Review-Befunde Phase 1 beheben

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** AP-1.rev

**Ziel & Kontext:**
Befunde 1–4 und 6–12 aus dem Review-Bericht in AP-1.rev beheben.

**Betroffene Dateien:**
- `supabase/migrations/20261219170000_set_current_season.sql`, `supabase/tests/005_set_current_season.test.sql` (neu)
- `src/features/admin/api.ts`, `SeasonsAdmin.tsx`, `TeamsAdmin.tsx`, `TrainersAdmin.tsx` (ändern)
- `src/features/auth/passwordRules.ts` (+ Test), `AuthProvider.tsx` (ändern)
- `supabase/config.jsonc` (ändern: `functions.invite-trainer.verify_jwt = false`)
- `.github/workflows/*.yml`, `scripts/ci/set-auth-config.sh` (neu/ändern)
- `DOKUMENTATION.md` (Erster Admin)

**Vorgehen:**
Siehe Befundliste in AP-1.rev; Umsetzung in der Übergabenotiz.

**Akzeptanzkriterien:**
- [x] pgTAP 25 Tests grün, Vitest 30 Tests grün, lint/typecheck/build grün.
- [x] Function antwortet lokal ohne Token 401, Trainer 403, Admin 200.
- [x] Deploy setzt CI-Prüfungen voraus.

**Tests:**
- Siehe Akzeptanzkriterien; Phasen-Integrationstest nach dem ersten Deployment.

**Übergabenotiz:**
Erledigt am 2026-12-19. Neue DB-Funktion `public.set_current_season(p_season_id uuid)`
(security invoker, nur Admin, atomar). `safeRedirectTarget` lehnt `\` ab.
`AuthProvider` ruft beim Abmelden `queryClient.clear()`. Admin-Formulare
fangen Fehler von `mutateAsync` ab. `verify_jwt` für `invite-trainer` aus
(Function prüft selbst). CI scannt `.env*` auf `sb_secret_|service_role`.
Deploy ruft `ci.yml` als Vorbedingung auf und setzt die Auth-Einstellungen.
Erster Admin: Anleitung in `DOKUMENTATION.md` Abschnitt 7.

---

### AP-1.doc: Dokumentation Phase 1 aktualisieren

**Status:** ☑ erledigt
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** AP-1.rev (und ggf. Korrektur-APs)

**Ziel & Kontext:**
`DOKUMENTATION.md` und `reference_file_map.md` auf den Stand nach Phase 1
bringen, damit das Projekt ohne Kenntnis dieses Plans erweiterbar bleibt.

**Betroffene Dateien:**
- `DOKUMENTATION.md` (neu)
- `reference_file_map.md` (ändern)

**Vorgehen:**
1. `DOKUMENTATION.md` mit diesen Abschnitten anlegen: 1 Überblick,
   2 Architektur (Browser → React-App → supabase-js → Postgres mit RLS /
   Edge Functions; als ASCII-Diagramm), 3 Datenmodell, 4 Komponenten im
   Detail, 5 Konventionen (Feature-Ordner, Migrationen nur per CLI,
   Datenschutz-Regeln), 6 Erweiterungspunkte (z. B. „Neue Rolle
   hinzufügen", „Neuen Bereich in der Navigation hinzufügen"), 7 Setup &
   Betrieb (lokal starten, Deployment, Reaktivieren eines pausierten
   Supabase-Projekts, Backup einspielen), 8 Offene Punkte.
2. Alle Übergabenotizen der Phase 1 durchgehen und einarbeiten.
3. Datei-Map gegen den tatsächlichen Dateibestand abgleichen.
4. „Stand"-Datum in beiden Dateien setzen.

**Akzeptanzkriterien:**
- [ ] Jede in Phase 1 neue/geänderte Datei hat eine aktuelle Zeile in der Datei-Map.
- [ ] Erweiterungspunkte (Abschnitt 6) decken die neue Funktionalität ab.
- [ ] Kein Verweis in der Dokumentation zeigt auf nicht existierende Dateien/Funktionen.

**Tests:**
- Stichprobe: Zwei zufällige Zeilen der Datei-Map gegen den echten Dateiinhalt prüfen.

**Übergabenotiz:**
Erledigt am 2026-12-19: `DOKUMENTATION.md` neu (Abschnitte 1–8 inkl.
„Ersten Admin anlegen", Backup einspielen, pausiertes Projekt),
`reference_file_map.md` abgeglichen.

---

### Phase 2: Anwesenheit

Branch: `phase-2-anwesenheit`

**Ergänzende Vorgaben des Nutzers (19.12.2026), in den APs unten eingearbeitet:**
1. Trainingsserien mit Start- und Enddatum (AP-2.2).
2. Termine bearbeiten und löschen, einzeln oder „diesen und alle folgenden“ einer Serie (AP-2.1 `series_id`, AP-2.2).
3. Import von Spielerlisten nur für Admins (in der App, AP-2.6); Trainer fügen einzelne Spieler manuell hinzu (besteht seit AP-1.8).
4. Notizbereich zu jedem Spieler (AP-2.1 Tabelle `player_notes`, AP-2.7).
5. Co-Trainer und Betreuer als eigener Bereich am Ende der Liste (AP-2.1 Spalte `players.squad_role`, AP-2.3, AP-2.4, AP-2.7).

### AP-2.1: Datenmodell Termine und Anwesenheit

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** Phase 1 abgeschlossen

**Ziel & Kontext:**
Anwesenheit hängt an Terminen einer Mannschaft. Terminarten wie in der
bisherigen Excel-Liste: Training (`T`), Meisterschaft (`MS`),
Freundschaftsspiel (`FS`), Turnier (`TN`), Hallentraining (`HAT`).
Status: anwesend (`1`), entschuldigt (`E`), unentschuldigt (`U`).
Rechte wie bei `players`: lesen alle Angemeldeten, schreiben nur
`public.is_trainer_of(team_id)` (Funktion aus AP-1.3).

**Betroffene Dateien:**
- `supabase/migrations/<timestamp>_events_attendance.sql` (neu)
- `supabase/tests/002_attendance_rls.test.sql` (neu)
- `supabase/tests/003_player_notes_rls.test.sql` (neu)
- `supabase/seed.sql` (ändern: je Seed-Mannschaft 6 Termine, teils mit Anwesenheit; U11 bekommt einen Co-Trainer und einen Betreuer)
- `src/lib/database.types.ts` (neu generieren)
- `reference_file_map.md` (ändern)

**Vorgehen (TDD):**
1. pgTAP-Tests zuerst (Testfälle unten), rot bestätigen, committen.
2. Migration:
   - Enum `event_type` = (`'training'`, `'meisterschaft'`, `'freundschaftsspiel'`, `'turnier'`, `'hallentraining'`).
   - Enum `attendance_status` = (`'anwesend'`, `'entschuldigt'`, `'unentschuldigt'`).
   - Enum `squad_role` = (`'spieler'`, `'co_trainer'`, `'betreuer'`); Spalte
     `players.squad_role squad_role not null default 'spieler'`. Co-Trainer und
     Betreuer sind Einträge der Kaderliste (keine Konten) und stehen in allen
     Listen in einem eigenen Bereich am Ende. `captain_role` nur bei `spieler`
     erlaubt (Check-Constraint).
   - `events(id uuid pk, team_id uuid not null references teams on delete cascade, type event_type not null, starts_at timestamptz not null, ends_at timestamptz, location text, opponent text, is_home boolean, note text, series_id uuid, created_by uuid references profiles default auth.uid(), created_at timestamptz default now(), check (ends_at is null or ends_at > starts_at))`; Index auf `(team_id, starts_at)` und auf `series_id`. `series_id` ist bei allen Terminen einer Trainingsserie gleich (vom Frontend vergeben) und erlaubt „diesen und alle folgenden“ bearbeiten/löschen.
   - `attendance(event_id uuid references events on delete cascade, player_id uuid references players on delete cascade, status attendance_status not null, updated_by uuid references profiles default auth.uid(), updated_at timestamptz not null default now(), primary key (event_id, player_id))`.
   - Trigger auf `attendance`: Spieler muss zur Mannschaft des Termins gehören, sonst Exception.
   - View `player_attendance_stats` (`security_invoker = true`): je `player_id`
     und `season_id` die Spalten `events_total` (Termine der Mannschaft in der
     Saison bis heute), `present`, `excused`, `unexcused`, `present_pct`
     (numeric, 0–100, 1 Nachkommastelle; 0 wenn keine Termine).
   - `player_notes(id uuid pk, player_id uuid not null references players on delete cascade, body text not null check (length(body) between 1 and 2000), created_by uuid references profiles default auth.uid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now())`; Index auf `(player_id, created_at desc)`.
   - RLS: SELECT `to authenticated using (true)`; INSERT/UPDATE/DELETE auf
     `events` mit `is_trainer_of(team_id)`; auf `attendance` mit
     `is_trainer_of((select team_id from events where id = event_id))`.
   - RLS `player_notes` (abweichend: auch Lesen nur eigene Mannschaft):
     SELECT/INSERT mit `is_trainer_of(<team des Spielers>)`; UPDATE/DELETE
     zusätzlich nur eigene Notiz (`created_by = auth.uid()`) oder Admin.

**Testfälle (pgTAP):**
- Trainer 1 legt Termin für U11 an → ok; für U13 → Fehler.
- Trainer 1 setzt Anwesenheit für Spieler aus U11 bei U11-Termin → ok.
- Trainer 1 setzt Anwesenheit bei U13-Termin → Fehler.
- Anwesenheit eines U13-Spielers bei U11-Termin (als Admin) → Exception aus Trigger.
- Trainer 1 liest Anwesenheit von U13 → erlaubt.
- `player_attendance_stats`: 4 Termine, 3 anwesend, 1 unentschuldigt → `present_pct = 75.0`, `unexcused = 1`.
- anon liest `events` → keine Zeilen.
- `captain_role = 'C'` bei `squad_role = 'betreuer'` → Fehler.
- Notizen: Trainer 1 legt Notiz zu U11-Spieler an → ok; liest Notizen eines U13-Spielers → 0 Zeilen; legt Notiz zu U13-Spieler an → Fehler; Trainer 2 (U13) ändert fremde Notiz nicht; Admin liest alle.

**Akzeptanzkriterien:**
- [ ] Alle pgTAP-Tests grün; `npx supabase db reset` läuft durch.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Siehe Testfälle.

**Übergabenotiz:**
Erledigt am 2026-12-19. Migration `20261219200000_events_attendance.sql`: Enums `event_type`, `attendance_status`, `squad_role`; Spalte `players.squad_role` (Kapitän nur bei Spielern); Tabellen `events` (mit `series_id`), `attendance`, `player_notes`; Trigger setzen `created_by`/`updated_by` aus der Sitzung, prüfen Mannschaft bei Anwesenheit und schützen Verfasser von Notizen; Hilfsfunktion `team_of_player(uuid)` (security definer); View `player_attendance_stats` (security_invoker, Termine bis jetzt innerhalb der Saisondaten, Datum in Europe/Rome). Seed: je U11/U13 sechs Termine relativ zu heute (Trainingsserie + Meisterschaft), Anwesenheit für vergangene Termine, U11 mit Co-Trainer und Betreuer. Handrechnung Seed: Eiche 2 anwesend / 5 Termine = 40.0 % (View stimmt). Tests rot bestätigt, dann grün.

---

### AP-2.2: Termine anlegen und Trainingsserien erzeugen

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-2.1

**Ziel & Kontext:**
Trainer legen Termine für ihre Mannschaft an – einzeln oder als
Trainingsserie (z. B. „jeden Montag und Mittwoch 17:15–18:45 vom
14.09. bis 30.11."). Die Serie hat ein frei wählbares **Startdatum und
Enddatum** (Pflichtfelder). Termine lassen sich **bearbeiten und löschen** –
bei Serienterminen wahlweise „nur diesen“ oder „diesen und alle folgenden“.
Tabelle `events` aus AP-2.1 (Spalte `series_id`).

**Betroffene Dateien:**
- `src/features/attendance/recurrence.ts` (neu) – `generateSeries(input: SeriesInput): { starts_at: string; ends_at: string }[]`
- `src/features/attendance/recurrence.test.ts` (neu)
- `src/features/attendance/api.ts` (neu) – `useEvents(teamId, from, to)`, `useCreateEvents()`, `useUpdateEvent()`, `useDeleteEvent()`
- `src/features/attendance/EventForm.tsx`, `SeriesForm.tsx` (neu)
- `src/features/attendance/EventListPage.tsx` (neu) – `/anwesenheit/:teamId`
- `src/features/attendance/eventLabels.ts` (neu) – Anzeige-Namen und Kürzel (T, MS, FS, TN, HAT)
- `src/features/attendance/seriesEdit.ts` + Test (neu) – `applyTimeChange(events, startTime, endTime): {id, starts_at, ends_at}[]` (behält das Datum in `Europe/Rome`, setzt neue Uhrzeiten)
- `src/features/attendance/EventEditDialog.tsx` (neu) – Bearbeiten/Löschen mit Auswahl „nur diesen / diesen und alle folgenden“
- `src/router.tsx` (ändern), `reference_file_map.md` (ändern)

**Vorgehen (TDD für `generateSeries`):**
1. `SeriesInput = { weekdays: number[] /* 1=Mo … 7=So */, startTime: 'HH:MM', endTime: 'HH:MM', from: 'YYYY-MM-DD', to: 'YYYY-MM-DD', skipDates?: string[] }`.
   Ergebnis in UTC-ISO-Strings, berechnet in Zeitzone `Europe/Rome`
   (Bibliothek `date-fns` + `date-fns-tz` oder `@date-fns/tz`).
2. Testfälle zuerst (unten), rot committen, dann implementieren.
3. `EventListPage`: Termine der Mannschaft, neueste zuerst, gruppiert nach
   Monat; Kürzel und Farbe je Terminart; bei Schreibrecht Buttons
   „Termin" und „Trainingsserie".
4. Formulare: Terminart, Datum, Beginn, Ende, Ort, Gegner (nur bei
   Spielarten), Heim/Auswärts, Notiz. Serienformular: Wochentage, Beginn,
   Ende, **Startdatum, Enddatum**, Ort; Vorschau „Es werden N Termine
   angelegt“ vor dem Speichern; alle Termine bekommen eine gemeinsame
   `series_id` (`crypto.randomUUID()`).
5. Bearbeiten: Termin antippen → Dialog. Bei Serienterminen Auswahl
   „Nur diesen Termin“ / „Diesen und alle folgenden“; bei „folgenden“
   werden Uhrzeit, Ort und Notiz für alle Termine derselben `series_id` mit
   `starts_at >=` diesem Termin geändert (Uhrzeit über `applyTimeChange`).
6. Löschen mit Bestätigung („Anwesenheit dieses Termins wird ebenfalls
   gelöscht“), ebenfalls mit Auswahl einzeln / diesen und alle folgenden.

**Testfälle `generateSeries`:**
- Mo+Mi, 17:15–18:45, 2026-09-14 bis 2026-09-27 → 4 Termine; erster `2026-09-14T15:15:00.000Z`.
- Zeitumstellung: Mo 17:00–18:00 vom 2026-10-19 bis 2026-11-02 → `…T15:00Z`, `2026-10-26T16:00Z`, `2026-11-02T16:00Z`.
- `skipDates: ['2026-09-16']` entfernt genau diesen Termin.
- `from > to` → leeres Array; `endTime <= startTime` → wirft Fehler.
- `applyTimeChange`: zwei Termine vor/nach der Zeitumstellung auf 18:00–19:30 → `…T16:00Z` (Sommerzeit) bzw. `…T17:00Z` (Winterzeit), Datum unverändert.

**Akzeptanzkriterien:**
- [ ] Alle Vitest-Tests grün.
- [ ] Klickpfad: Trainer 1 legt Serie Mo+Mi für 4 Wochen an → 8 Termine erscheinen; einen löschen → 7; „diesen und alle folgenden“ ab Termin 5 löschen → 4.
- [ ] Klickpfad: Uhrzeit eines Serientermins „diesen und alle folgenden“ auf 18:00 ändern → frühere Termine unverändert.
- [ ] Trainer 1 sieht bei U13 keine Anlegen-Buttons.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Siehe Testfälle; Klickpfad bei 390 px.

**Übergabenotiz:**
Erledigt am 2026-12-19. Zeitzonen-Helfer ohne Zusatzbibliothek in `src/lib/zonedTime.ts` (Intl, Europe/Rome; `toUtcIso`, `toZoned`, `todayZoned`, `addDays`, `weekdayOf`, `formatDate`, `formatMonth`) statt date-fns-tz. `generateSeries` mit Obergrenze 300 Termine. Terminliste mit Reitern „Anstehend/Vergangen“ (aktuelle Saison der Mannschaft), Anlegen per Modal (`components/ui/Modal.tsx`), Bearbeiten über ✎ mit `EventEditDialog` (nur diesen / diesen und alle folgenden; „folgende“ per Upsert mit `applyTimeChange`). Klickpfad Playwright 390 px: Serie Mo+Mi 04.–31.01.2027 → 8 Termine; ab 5. „alle folgenden“ löschen → 4; einen löschen → 3; Uhrzeit ab 2. auf 18:00–19:30 → erster unverändert; U13 ohne Anlegen-Knöpfe.

---

### AP-2.3: Anwesenheit am Handy erfassen

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-2.2

**Ziel & Kontext:**
Kernfunktion am Trainingsplatz: Trainer öffnet den heutigen Termin und
tippt pro Spieler den Status. Muss mit einer Hand am Handy in unter einer
Minute für 20 Spieler gehen.

**Betroffene Dateien:**
- `src/features/attendance/AttendancePage.tsx` (neu) – `/anwesenheit/termin/:eventId`
- `src/features/attendance/AttendanceRow.tsx` (neu)
- `src/features/attendance/api.ts` (ändern) – `useAttendance(eventId)`, `useSetAttendance()` (Upsert), `useSetAllPresent(eventId)`
- `src/features/attendance/toggleStatus.ts` (neu) – `toggleStatus(current: AttendanceStatus | null, pressed: AttendanceStatus): AttendanceStatus | null` (liefert `pressed`, wenn verschieden von `current`, sonst `null`)
- `src/features/attendance/*.test.ts(x)` (neu)
- `src/features/teams/HomePage.tsx` (ändern) – Karte „Heute" mit direktem Link auf den heutigen Termin
- `src/router.tsx`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Liste aller aktiven Spieler der Mannschaft, sortiert nach Nachname.
   Pro Zeile drei große Knöpfe „✓" (anwesend, grün), „E" (gelb),
   „U" (rot); aktiver Status ausgefüllt. Erneutes Tippen auf aktiven
   Status entfernt den Eintrag.
2. Knopf „Alle anwesend" setzt für alle Spieler ohne Eintrag `anwesend`
   (nur `squad_role = 'spieler'`).
2a. Unter den Spielern ein eigener Bereich „Co-Trainer & Betreuer“ mit
   denselben Knöpfen; diese zählen nicht in den Spieler-Zähler.
3. Optimistische Aktualisierung mit TanStack Query; bei Fehler Rücksetzen
   und Hinweis „Speichern fehlgeschlagen – bitte erneut tippen".
4. Kopfzeile: Datum, Terminart, Zähler „14 / 18 anwesend".
5. Ohne Schreibrecht: gleiche Ansicht, Knöpfe deaktiviert (nur Anzeige).

**Akzeptanzkriterien:**
- [ ] Klickpfad: Trainer 1 öffnet heutigen U11-Termin von der Startseite, „Alle anwesend", dann zwei Spieler auf „E" → Zähler stimmt; Neuladen zeigt denselben Stand.
- [ ] Trainer 1 öffnet U13-Termin: Status sichtbar, Knöpfe nicht bedienbar.
- [ ] Knöpfe mind. 44 × 44 px bei 360 px Breite, kein horizontales Scrollen.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest `toggleStatus`: `(null, 'anwesend')` → `'anwesend'`; `('anwesend', 'entschuldigt')` → `'entschuldigt'`; `('anwesend', 'anwesend')` → `null`.
- Komponententest: „Alle anwesend" ruft Mutation mit allen Spielern ohne Eintrag auf.

**Übergabenotiz:**
Erledigt am 2026-12-19. `AttendancePage` (/anwesenheit/termin/:eventId) mit `AttendanceRow` (Knöpfe 44×44), optimistischem `useSetAttendance` (Upsert/Delete, Rücksetzen bei Fehler), „Alle anwesend“ nur für Spieler ohne Eintrag, eigener Bereich „Co-Trainer & Betreuer“ (zählt nicht mit). Startseite: Karte „Heute“ (`TodayCard`) und Links Termine/Auswertung je eigener Mannschaft; Spielerzähler zählt nur `squad_role = spieler`. Klickpfad: heutiger U11-Termin, Alle anwesend, 2× E → 3/5, nach Neuladen gleich; scrollWidth 390; U13-Termin Knöpfe deaktiviert.

---

### AP-2.4: Auswertung und Leseansicht aller Mannschaften

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-2.3

**Ziel & Kontext:**
Wie die bisherige Excel-Auswertung: pro Spieler Anzahl anwesend, Prozent,
Anzahl unentschuldigt (View `player_attendance_stats` aus AP-2.1).
Zusätzlich die Matrix-Ansicht (Spieler × Termine) wie in Excel und ein
Einstieg für alle Mannschaften.

**Betroffene Dateien:**
- `src/features/attendance/AttendanceOverviewPage.tsx` (neu) – `/anwesenheit`: Liste aller Mannschaften, eigene oben
- `src/features/attendance/TeamStatsPage.tsx` (neu) – `/anwesenheit/:teamId/auswertung`
- `src/features/attendance/AttendanceMatrix.tsx` (neu)
- `src/features/attendance/api.ts` (ändern) – `useTeamStats(teamId, seasonId)`, `useAttendanceMatrix(teamId, from, to)`
- `src/router.tsx`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. `/anwesenheit`: Karten pro Mannschaft der aktuellen Saison; eigene
   Mannschaften zuerst und markiert „bearbeitbar".
2. Auswertung (nur Spieler; Co-Trainer und Betreuer in eigenem Bereich
   darunter): Tabelle Spieler | Anwesend | % | Entschuldigt |
   Unentschuldigt; sortierbar nach % und Name; Filter nach Terminart
   (alle / nur Training / nur Spiele) – Filter im Frontend aus den
   Rohdaten berechnet, wenn die View ihn nicht hergibt.
3. Matrix: Zeilen Spieler, Spalten Termine (Datum + Kürzel), Zellen
   1 / E / U farbig; erste Spalte fixiert, horizontal scrollbar.

**Akzeptanzkriterien:**
- [ ] Werte der Auswertung stimmen für die Seed-Daten mit einer Handrechnung überein (in Übergabenotiz festhalten).
- [ ] Trainer 1 sieht Auswertung und Matrix von U13 ohne Bearbeitungsmöglichkeit.
- [ ] Matrix bei 390 px bedienbar (horizontal scrollbar, Namen bleiben sichtbar).
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest für die Filterfunktion nach Terminart (alle / Training / Spiele) mit 5 Beispielterminen.
- Manuell: Klickpfade oben.

**Übergabenotiz:**
Erledigt am 2026-12-19. Auswertung wird im Frontend aus Rohdaten berechnet (`matrixStats.ts`: `filterEvents`, `computeStats`), damit der Filter Alle/Training/Spiele überall gilt; Rohdaten per `useAttendanceMatrix` (Termine bis jetzt, Kader, Anwesenheit über Join `events!inner`). Hallentraining zählt als Training. `TeamStatsPage` mit Tabelle (sortierbar nach Name/%) und Matrix (`AttendanceMatrix`, erste Spalte fixiert); `AttendanceOverviewPage` mit eigenen Mannschaften oben („bearbeitbar“). Handrechnung Seed U13: Bach 3/5 = 60,0 % (1 U), Wiese 2/5 = 40,0 % (2 E), übrige 4/5 = 80,0 % – App und View `player_attendance_stats` stimmen überein.

---

### AP-2.5: Export nach Excel

**Status:** ☑ erledigt
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** AP-2.4

**Ziel & Kontext:**
Trainer und Vereinsleitung wollen die Anwesenheit weiterhin als Excel
haben (z. B. für Berichte). Export der Matrix einer Mannschaft im
bisherigen Format.

**Betroffene Dateien:**
- `src/features/attendance/exportXlsx.ts` (neu) – `buildAttendanceWorkbook(data: MatrixData): WorkBook`
- `src/features/attendance/exportXlsx.test.ts` (neu)
- `src/features/attendance/TeamStatsPage.tsx` (ändern: Button „Als Excel herunterladen")
- `package.json` (ändern: `xlsx` von `https://cdn.sheetjs.com` in aktueller Version, NICHT das veraltete npm-Paket)
- `reference_file_map.md` (ändern)

**Vorgehen:**
1. Blatt „Anwesenheit": Zeile 1 `Name`, `Geburtsdatum`, dann Datum je
   Termin (TT.MM.JJJJ); Zeile 2 Kürzel der Terminart; ab Zeile 3 je
   Spieler `1`/`E`/`U`/leer; am Ende Spalten `Anwesend`, `Prozent`,
   `Unentschuldigt`.
2. Dateiname `Anwesenheit_<Mannschaft>_<Saison>.xlsx`.
3. `xlsx` per dynamischem `import()` laden, damit es nicht im Haupt-Bundle landet.

**Akzeptanzkriterien:**
- [ ] Exportierte Datei öffnet sich in Excel/LibreOffice; Layout wie beschrieben.
- [ ] Haupt-Bundle wächst um weniger als 10 kB (Vergleich `npm run build` vorher/nachher).
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest: Workbook für 2 Spieler × 3 Termine; Zellen A1, C1, C2, C3 und Prozentspalte prüfen.

**Übergabenotiz:**
Erledigt am 2026-12-19. Abweichung: statt SheetJS (`xlsx` vom CDN) wird `write-excel-file` (npm, aktiv gepflegt, MIT) verwendet – der SheetJS-CDN ist aus der Entwicklungsumgebung nicht erreichbar und das npm-Paket `xlsx` ist veraltet. Reine Funktion `buildAttendanceRows(data)` (Layout wie Excel-Liste, Co-Trainer/Betreuer als eigener Bereich am Ende, Export berücksichtigt den gewählten Filter) und `downloadAttendanceXlsx` mit dynamischem `import('write-excel-file/browser')` → eigener Chunk (≈74 kB), Haupt-Bundle unverändert. Dateiname `Anwesenheit_<Mannschaft>_<Saison>.xlsx` (`/` → `-`). Download im Browser getestet und mit openpyxl geöffnet: Layout und Werte korrekt.

---

### AP-2.6: Spielerlisten-Import für Admins (in der App)

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-2.1 und AP-2.5 (liest Excel mit `read-excel-file`, per dynamischem `import()`)

**Ziel & Kontext:**
Spielerlisten (und optional die bisherige Anwesenheit ab 10.08.2026) aus
den Excel-Listen des Vereins übernehmen – **nur Admins**. Trainer fügen
einzelne Spieler weiterhin manuell hinzu (`PlayerForm`, AP-1.8). Der Import
läuft komplett im Browser: Die Datei wird lokal gelesen, nur die
übernommenen Zeilen gehen über die normale API (RLS, Admin) in die
Datenbank. Kein Service-Role-Key, kein Kommandozeilen-Skript. Format der
Liste siehe Abschnitt 3, „Anwesenheitsliste“. Echte Excel-Dateien kommen
nie ins Repo.

**Betroffene Dateien:**
- `src/features/import/parseAttendanceSheet.ts` (neu) – reine Parse-Funktion
- `src/features/import/parseAttendanceSheet.test.ts` (neu, Testdaten als Zeilen-Arrays im Test, erfundene Namen)
- `src/features/import/ImportPage.tsx` (neu) – `/admin/import`, nur Admin
- `src/features/import/api.ts` (neu) – `useImportSquad()`
- `src/features/admin/AdminPage.tsx`, `src/router.tsx`, `reference_file_map.md` (ändern)

**Vorgehen (TDD für den Parser):**
1. `parseAttendanceSheet(rows: unknown[][]): { players: { firstName: string; lastName: string; birthDate: string | null; captainRole: 'C' | 'VC' | null }[]; events: { date: string; type: EventType }[]; marks: { playerIndex: number; eventIndex: number; status: AttendanceStatus }[]; warnings: string[] }`.
   Regeln: Spalte A Name („Nachname Vorname“; nur ein Wort → `lastName`,
   `firstName` leer + Warnung), Spalte B Geburtsdatum (Excel-Seriennummer,
   Datum oder Text TT.MM.JJJJ); Termin-Spalten ab C, solange Zeile 1 ein
   Datum enthält; Zeile 2 Kürzel `T`/`MS`/`FS`/`TN`/`HAT` (unbekannt →
   `training` + Warnung); Zellen `1`/`E`/`U`; leer oder `-` → kein
   Eintrag; Zeilen ohne Namen, Summen und Legenden („Anwesend“,
   „Entschuldigt abwesend“, „Gesamt Einheiten:“) überspringen; Spalten
   nach den Terminen ignorieren; `C`/`VC` am Namen erkennen
   („Muster Max (C)“ oder „Muster Max C“); Formelfehler (`#REF!`) → Warnung.
2. ImportPage: Mannschaft wählen (aktuelle Saison), Datei wählen,
   Vorschau (Spielerliste, Anzahl Termine und Einträge, Warnungen),
   Häkchen „Bisherige Anwesenheit mitübernehmen“. Spieler, die es in der
   Mannschaft schon gibt (gleicher Vor- und Nachname), werden nicht
   doppelt angelegt.
3. Speichern: Spieler, dann (optional) Termine und Anwesenheit per
   Batch-Insert; Termine bekommen 17:00 als Startzeit, wenn keine Uhrzeit
   bekannt ist. Hat die Mannschaft im Zeitraum schon Termine, wird die
   Anwesenheit nicht importiert (Hinweis anzeigen).
4. Trainer sehen den Menüpunkt nicht; die Route ist `adminOnly`.

**Akzeptanzkriterien:**
- [ ] Parser-Tests grün.
- [ ] Import einer erfundenen Testliste lokal in eine leere Mannschaft: Auswertung in der App entspricht den Prozentwerten der Liste.
- [ ] Erneuter Import legt keine doppelten Spieler an.
- [ ] Trainer-Konto: `/admin/import` leitet weg; kein Menüeintrag.
- [ ] `git ls-files | grep -Ei '\.(xlsx|xls|csv)$'` ist leer.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Parser: Anzahl Spieler und Termine, Typ-Erkennung, `E`/`U` an bekannter Stelle, Legende übersprungen, `#REF!` → Warnung, C/VC erkannt.
- Komponententest: Vorschau zeigt Warnungen; Speichern ruft die Mutation mit den bereinigten Spielern auf.

**Übergabenotiz:**
Erledigt am 2026-12-19. Import nur für Admins unter `/admin/import` (Route `adminOnly`, Karte in der Verwaltung). Excel wird mit `read-excel-file` (dynamisch geladen) nur im Browser gelesen; bei mehreren Tabellenblättern Auswahl. `parseAttendanceSheet` erkennt Titelzeilen, Datum als Date/Seriennummer/Text, Kürzelzeile, C/VC am Namen („(C)“ oder „ VC“), überspringt Legenden/Summen, sammelt Warnungen. Vorschau mit editierbaren Namen und Häkchen je Person. `planImport` verhindert Dubletten (Vor-/Nachname, ohne Groß-/Kleinschreibung); C/VC nur, wenn in der Mannschaft frei. IDs werden im Browser vergeben; scheitert die Anwesenheit, werden die neuen Termine wieder gelöscht. Importierte Termine: 17:00, Notiz „aus Excel übernommen“. Klickpfad mit erfundener Datei in leere Mannschaft „Erste M.“: 4 Spieler, 4 Termine, 15 Einträge; Auswertung 75/100/50/75 % wie Datei; zweiter Import: 0 neu, Anwesenheit übersprungen; Trainer wird von /admin/import weggeleitet. Komponententest der ImportPage entfällt (Datei-Lesen per dynamischem Import in jsdom nicht sinnvoll), stattdessen Playwright.

---

### AP-2.7: Spielerkarte mit Notizen, Co-Trainer und Betreuer

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-2.1

**Ziel & Kontext:**
Jeder Spieler bekommt eine eigene Seite mit Stammdaten, Anwesenheitswerten
der Saison und einem **Notizbereich** (Tabelle `player_notes`, AP-2.1).
Notizen sehen nur Trainer der eigenen Mannschaft und Admins. In der
Kaderliste stehen **Co-Trainer und Betreuer** (Spalte `players.squad_role`)
in einem eigenen Bereich am Ende.

**Betroffene Dateien:**
- `src/features/teams/PlayerPage.tsx` (neu) – `/mannschaften/:teamId/spieler/:playerId`
- `src/features/teams/PlayerNotes.tsx` (neu)
- `src/features/teams/api.ts` (ändern) – `usePlayer`, `usePlayerNotes`, `useAddNote`, `useUpdateNote`, `useDeleteNote`
- `src/features/teams/PlayerForm.tsx` (ändern) – Auswahl Spieler / Co-Trainer / Betreuer; Kapitän nur bei Spieler; Geburtsdatum optional
- `src/features/teams/sortPlayers.ts` (ändern) – `groupSquad(players): { players; staff }`
- `src/features/teams/TeamDetailPage.tsx` (ändern) – Bereich „Co-Trainer & Betreuer“, Zeilen verlinken auf PlayerPage
- Tests zu `groupSquad` und PlayerNotes; `src/router.tsx`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. `groupSquad`: Spieler sortiert wie bisher, danach Co-Trainer, dann Betreuer (je nach Nachname).
2. PlayerPage: Name, Rolle, Geburtsdatum, Anwesenheit der aktuellen Saison
   (aus `player_attendance_stats`); Notizbereich nur rendern, wenn
   `canEditTeam` gilt.
3. Notizen: neueste zuerst, mit Datum und Verfasser; neue Notiz per
   Textfeld (max. 2000 Zeichen); eigene Notizen bearbeiten/löschen
   (Admin alle). Hinweis unter dem Feld: „Bitte keine Gesundheitsdaten eintragen.“

**Akzeptanzkriterien:**
- [ ] Klickpfad: Trainer 1 öffnet U11-Spieler, legt Notiz an, bearbeitet und löscht sie.
- [ ] Trainer 1 öffnet U13-Spieler: kein Notizbereich, keine Notizen geladen.
- [ ] Co-Trainer/Betreuer erscheinen in der Kaderliste und in der Anwesenheit am Ende.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest `groupSquad` mit gemischter Liste; Komponententest PlayerNotes (Anlegen ruft Mutation, leeres Feld deaktiviert Speichern).

**Übergabenotiz:**
Erledigt am 2026-12-19. `PlayerPage` (/mannschaften/:teamId/spieler/:playerId) mit Rolle, Geburtsdatum, Saisonwerten aus `player_attendance_stats`; Notizbereich `PlayerNotes` nur bei `canEditTeam` (sonst Hinweis, keine Abfrage). Notizen neueste zuerst mit Datum, Verfasser, „bearbeitet“; Bearbeiten/Löschen nur eigene (Admin alle), Löschen mit Bestätigung; Hinweis „keine Gesundheitsdaten“. `PlayerForm` mit Auswahl Spieler/Co-Trainer/Betreuer (Kapitän nur bei Spielern); `TeamDetailPage` mit Bereich „Co-Trainer & Betreuer“ und Links auf die Spielerseite. Knopf heißt weiterhin „Spieler hinzufügen“ (Rolle im Formular). Klickpfad 390 px: Notiz anlegen/bearbeiten/löschen bei U11; Betreuerin angelegt → erscheint im eigenen Bereich; U13-Spieler ohne Notizfeld.

---

### AP-2.rev: Unabhängiges Review Phase 2

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** AP-2.1 bis AP-2.7 (inkl. Phasen-Integrationstest)

**Ziel & Kontext:**
Unabhängige Qualitätsprüfung der Phase 2 durch einen Agenten, der an
keiner Implementierung beteiligt war. Nur lesend arbeiten – KEINE Datei verändern.

**Vorgehen:**
1. Jedes Implementierungs-AP gegen seine Akzeptanzkriterien prüfen (Stichproben im Code).
2. Phasen-Endzustand prüfen (Abschnitt 6, Phase 2) und Regressionscheck Phase 1.
3. Scope-Check gegen Abschnitt 2.
4. Sicherheits-Check: RLS auf `events`/`attendance`/`player_notes` (Notizen fremder Mannschaften nicht lesbar); View mit `security_invoker`; Import nur für Admins (Route und RLS); keine echten Personendaten im Repo (`git ls-files | grep -Ei '\.(xlsx|xls|csv)$'` leer).
5. Befunde mit Schweregrad, AP, Datei und Fundstelle in die Übergabenotiz.

**Akzeptanzkriterien:**
- [ ] Jedes Implementierungs-AP geprüft.
- [ ] Alle Befunde dokumentiert.
- [ ] Keine Datei verändert.

**Tests:**
- entfällt (Review-AP).

**Übergabenotiz:**
Review am 2026-12-19 durch frischen, nur lesenden Agenten. lint, typecheck,
Vitest 67, pgTAP 58 grün. Kein kritischer Befund; Phase mergebar.
Befunde (alle in AP-2.fix1 behandelt):
1. mittel – `useAttendanceMatrix` lud Anwesenheit ohne Seitenaufteilung; ab 1000 Einträgen (PostgREST `max_rows`) wären Auswertung/Export abgeschnitten.
2. gering – `useSetAttendance` lief parallel (Reihenfolge bei Doppeltippen), `player-stats` nicht invalidiert.
3. gering – „diesen und alle folgenden“ bearbeiten per Upsert überschrieb `created_by` und konnte gleichzeitig gelöschte Termine wieder anlegen; Abfragen ohne `team_id`-Filter.
4. gering – `events.created_by` per Update änderbar; Mannschaftswechsel eines Termins ließ unpassende Anwesenheit zurück.
5. gering – Import: Dubletten-Zuordnung innerhalb der Datei exakt statt normalisiert; Fehler der Überlappungsprüfung ignoriert; Meldungen bei Teilfehlern unklar.
6. Hinweis – Import ist per Route nur für Admins; RLS beschränkt Trainer ohnehin auf die eigene Mannschaft (keine zusätzlichen Rechte). In der Doku präzisiert.
Geprüft und in Ordnung: RLS `player_notes` (fremde Notizen nicht lesbar, Verfasser nicht fälschbar), `team_of_player` (definer, `search_path`, Grants), View mit `security_invoker` ohne anon-Rechte, Zeitzonenlogik, keine Personendaten/Schlüssel im Repo, Abweichungen (write-/read-excel-file, Intl-Helfer) akzeptabel.

---

### AP-2.fix1: Review-Befunde Phase 2 beheben

**Status:** ☑ erledigt
**Umfang:** S
**Modell:** opus
**Abhängigkeiten:** AP-2.rev

**Ziel & Kontext:**
Befunde 1–5 aus dem Review-Bericht in AP-2.rev beheben.

**Betroffene Dateien:**
- `src/features/attendance/api.ts` (ändern)
- `src/features/import/api.ts`, `src/features/import/planImport.ts` (ändern)
- `supabase/migrations/20261219210000_events_protect.sql`, `supabase/tests/004_events_protect.test.sql` (neu)

**Vorgehen:**
Siehe Befundliste in AP-2.rev; Umsetzung in der Übergabenotiz.

**Akzeptanzkriterien:**
- [x] pgTAP 61, Vitest 67, lint/typecheck grün.
- [x] Auswertung mit mehr als 1000 Anwesenheitseinträgen stimmt mit der View überein.

**Tests:**
- Lokal 2149 Einträge für U11 erzeugt: Auswertung zeigt für Ahorn 307 anwesend, gleich `player_attendance_stats`.

**Übergabenotiz:**
Erledigt am 2026-12-19. Matrix lädt Anwesenheit seitenweise (1000er-Seiten, auf
Mannschaft und Zeitraum gefiltert, stabil sortiert). `useSetAttendance` mit
`scope` (Mutationen nacheinander) und Invalidierung von `player-stats`.
Serie „diesen und alle folgenden“: Einzel-Updates nur der geänderten Spalten,
Abfrage und Löschen mit `team_id`-Filter. Neue Migration: Trigger
`protect_event_update` hält `created_by`/`created_at` fest und verbietet
Mannschaftswechsel eines Termins. Import: gemeinsamer `nameKey`, Fehler der
Überlappungsprüfung wird gemeldet, klare Meldungen bei Teilfehlern
(„Spieler übernommen, …“), Ergebnis des Aufräumens geprüft.

---

### AP-2.doc: Dokumentation Phase 2 aktualisieren

**Status:** ☑ erledigt
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** AP-2.rev (und ggf. Korrektur-APs)

**Ziel & Kontext:**
`DOKUMENTATION.md` und `reference_file_map.md` auf den Stand nach Phase 2 bringen.

**Betroffene Dateien:**
- `DOKUMENTATION.md`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Übergabenotizen der Phase 2 durchgehen.
2. Abschnitte 3 (Termine, Anwesenheit, View), 4 (Feature `attendance`), 6 (z. B. „Neue Terminart hinzufügen"), 7 (Import-Anleitung) ergänzen.
3. Datei-Map abgleichen, „Stand"-Datum setzen.

**Akzeptanzkriterien:**
- [ ] Jede in Phase 2 neue/geänderte Datei hat eine aktuelle Zeile in der Datei-Map.
- [ ] Erweiterungspunkte decken die neue Funktionalität ab.
- [ ] Keine toten Verweise.

**Tests:**
- Stichprobe: zwei Zeilen der Datei-Map gegen echten Dateiinhalt prüfen.

**Übergabenotiz:**
Erledigt am 2026-12-19. `DOKUMENTATION.md`: Überblick, Datenmodell (events, attendance, player_notes, squad_role, View, Trigger, Rechte inkl. Notizen), Komponenten (Anwesenheit, Export, Import, Spielerseite), Erweiterungspunkte (neue Terminart, Kaderrolle, Auswertung), Import-Anleitung in Abschnitt 7, offene Punkte. Datei-Map auf Phase-2-Stand, fehlende Zeile `src/router.tsx` ergänzt. Stichprobe: `groupSquad` (sortPlayers.ts) und `protect_event_update` (Migration 20261219210000) stimmen mit der Map überein.

---

### Phase 3: Feldeinteilung

Branch: `phase-3-felder`

> **Neuplanung 2026-12-19** nach den Vorgaben des Nutzers (ersetzt den
> ursprünglichen Plan mit 30-Minuten-Wochenplan und Ausnahmen). Vorgaben:
> - 6 buchbare Plätze: Mortin – Naturrasen Nord, Naturrasen Süd, Kunstrasen
>   Nord, Kunstrasen Süd; Moos – Naturrasen, Kunstrasen. In Mortin bilden
>   Nord + Süd zusammen ein ganzes Feld; die Plätze in Moos sind je ein
>   ganzes Feld (Annahme, beim Nutzer nachgefragt).
> - Anzeige als Raster wie in der Excel-Vorlage „Gesamtplan“ (Blatt
>   „Variante 1“/„Hinrunde“): Zeilen = Plätze, gruppiert nach Anlage;
>   Spalten = **15-Minuten-Kästchen**; ein 1,5-h-Training = 6 Kästchen.
> - Vor jeder Trainingseinheit ein **graues Kästchen** (15 min) für die
>   Kabinennummer und als Aufbaupuffer; es belegt den Platz mit.
> - Der Admin trägt die Einteilung im Voraus ein und gibt Zeitfenster zur
>   Buchung frei. Trainer buchen freie, freigegebene Kästchen für die eigene
>   Mannschaft und löschen eigene Buchungen – direkt durch Anklicken im Raster.
> - Der Admin darf einen belegten Platz zusätzlich vergeben → geteilt
>   (Viertelfeld); höchstens 2 Mannschaften gleichzeitig je Platz.
> - Spiele (MS/FS): U10, U11 brauchen ein halbes Feld (z. B. KR Süd);
>   U12, U13, B-Jugend, A-Jugend, Junioren, Erste Mannschaft ein ganzes Feld.
> - Verknüpfung mit Terminen: Im Termin steht Platz + Kabine, sonst
>   „Noch kein Feld zugewiesen“.

### AP-3.1: Datenmodell Plätze, Buchungen, Freigaben

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** Phase 2 abgeschlossen

**Ziel & Kontext:**
Tabellen für Anlagen, Plätze, Buchungen im 15-Minuten-Raster und
Freigabefenster. Rechte ausschließlich über RLS und Trigger: Admin darf
alles; Trainer dürfen für die eigene Mannschaft nur innerhalb freigegebener
Fenster und nur auf freien Kästchen buchen und nur Buchungen der eigenen
Mannschaft löschen. Bestehende Hilfsfunktionen: `public.is_admin()`,
`public.is_trainer_of(team uuid)` (AP-1.3).

**Betroffene Dateien:**
- `supabase/migrations/<timestamp>_fields.sql` (neu)
- `supabase/tests/007_fields_rls.test.sql` (neu)
- `supabase/seed.sql` (ändern: Anlagen, 6 Plätze, Farben/Feldbedarf der Seed-Mannschaften, einige Buchungen und Freigaben relativ zu `current_date`)
- `src/lib/database.types.ts` (neu generieren)

**Vorgehen (TDD):**
1. pgTAP-Tests zuerst, rot bestätigen.
2. Migration:
   - `venues(id uuid pk, name text unique not null, sort_order int not null default 0)`.
   - `fields(id uuid pk, venue_id uuid not null references venues on delete cascade, name text not null, short_name text not null, full_field_key text, sort_order int not null default 0, unique (venue_id, name))`.
     `full_field_key`: Plätze mit gleichem Schlüssel bilden zusammen ein ganzes Feld (Mortin Naturrasen Nord/Süd = `mortin-rasen`, Kunstrasen Nord/Süd = `mortin-kr`); `null` = Platz ist selbst ein ganzes Feld.
   - `teams` erweitern: `color text` (Hex, z. B. `#00B0F0`), `field_need text not null default 'halb' check (field_need in ('halb','ganz'))`.
   - Enum `booking_kind` = (`training`, `spiel`, `sperre`, `sonstiges`).
   - `field_bookings(id uuid pk, field_id uuid not null references fields on delete cascade, date date not null, start_time time not null, end_time time not null, team_id uuid references teams on delete cascade, kind booking_kind not null default 'training', cabin text, with_buffer boolean not null default true, note text, event_id uuid references events on delete set null, created_by uuid references auth.users default auth.uid(), created_at timestamptz default now())`.
     Checks: Minuten von `start_time`/`end_time` durch 15 teilbar, `end_time > start_time`; `team_id` nur bei `kind = 'sperre'` optional.
     Belegter Zeitraum = `[start_time - 15 min (wenn with_buffer), end_time)`.
   - `field_windows(id uuid pk, field_id uuid not null references fields on delete cascade, date date not null, start_time time not null, end_time time not null, created_by uuid default auth.uid())` – freigegebene Fenster tagesgenau (wöchentliche Freigabe erzeugt das Frontend als mehrere Zeilen).
   - Trigger `check_field_booking` (security definer, `before insert or update`):
     a) Für Nicht-Admins: `is_trainer_of(team_id)` und `kind = 'training'`, sonst Fehler.
     b) Für Nicht-Admins: belegter Zeitraum vollständig in einem `field_windows`-Fenster desselben Platzes und Datums.
     c) Überschneidungen auf demselben Platz zählen (Ende = Beginn ist keine Überschneidung): Nicht-Admin → jede Überschneidung ist Fehler „Platz bereits belegt“; Admin → Fehler erst, wenn dadurch mehr als 2 Buchungen gleichzeitig wären oder eine `sperre` betroffen ist.
   - RLS: SELECT für `authenticated` auf allen neuen Tabellen. `venues`, `fields`, `field_windows`: Schreiben nur `is_admin()`. `field_bookings`: INSERT `is_admin() or is_trainer_of(team_id)`; UPDATE nur `is_admin()`; DELETE `is_admin() or is_trainer_of(team_id)`.
   - Grants wie in `20261219220000_explicit_grants.sql` (select/insert/update/delete an `authenticated`, `service_role`).
3. Seed: Mortin (Naturrasen Nord „NR Nord“, Naturrasen Süd „NR Süd“, Kunstrasen Nord „KR Nord“, Kunstrasen Süd „KR Süd“), Moos (Naturrasen, Kunstrasen); Farben der Seed-Mannschaften (U11 `#00B0F0`, U13 `#FFC000`, Erste M. `#002060`), `field_need` (U11 halb, U13 und Erste M. ganz).

**Testfälle (pgTAP):**
- Trainer 1 (U11) liest `fields`, `field_bookings` → erlaubt; legt `fields`/`field_windows` an → Fehler.
- Trainer 1 bucht U11 in einem freigegebenen, freien Fenster → ok; außerhalb eines Fensters → Fehler; auf belegtem Kästchen → Fehler; für U13 → Fehler; mit `kind = 'spiel'` → Fehler.
- Trainer 1 löscht eigene Buchung → ok; Buchung von U13 → 0 Zeilen.
- Admin bucht zweite Mannschaft auf belegtes Kästchen → ok (geteilt); dritte → Fehler.
- Startzeit 17:10 → Check-Verletzung; Puffer: Buchung 17:00 mit Puffer überschneidet Buchung bis 16:50 → Konflikt.

**Akzeptanzkriterien:**
- [ ] pgTAP grün (alle bisherigen Tests ebenfalls); `npx supabase db reset` läuft durch.
- [ ] Datei-Map aktualisiert.

**Übergabenotiz:**
Migration 20261219230000_fields.sql: venues, fields (full_field_key), teams.color/field_need, field_bookings (15-Min-Checks, with_buffer, event_id), field_windows; Trigger check_field_booking (Freigabe, belegt, max. 2 geteilt, Sperren, Advisory-Lock je Platz+Tag; ohne Benutzer-JWT = Systemzugriff). Seed: 6 Plätze, Buchungen/Freigaben relativ zu current_date.

---

### AP-3.2: Raster-Logik (reine Funktionen)

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-3.1

**Ziel & Kontext:**
Alles, was das Raster berechnet, ohne Supabase und vollständig testbar.

**Betroffene Dateien:**
- `src/features/fields/grid.ts` + `grid.test.ts` (neu)

**Vorgehen (TDD):**
1. `SLOT_MINUTES = 15`; `toMin('HH:MM')`, `fromMin(n)`; `gridRange(weekday)`: Mo–Fr 15:00–21:00, Sa/So 08:00–21:00, erweitert auf früheste/späteste Buchung des Tages.
2. `occupied(b)`: `[start - 15 (wenn with_buffer), end)`.
3. `layoutRow(bookings)`: je Platz die Blöcke mit Spaltenbeginn/-länge; überlappende Buchungen bekommen `lane` 0/1 (geteilt → Zeile halbiert).
4. `canTrainerBook(fieldId, start, end, bookings, windows)`: Fenster deckt `[start-15, end)` ab und nichts überschneidet sich.
5. `fieldNeedWarning(team, field, fields, bookings)`: Spiel einer `ganz`-Mannschaft auf einer Hälfte (Platz mit `full_field_key`), ohne dass die Partnerhälfte im gleichen Zeitraum für dieselbe Mannschaft gebucht ist → Warntext. `defaultFieldNeed(teamName)`: „U10“, „U11“ (und jünger) → halb; sonst ganz.
6. `bookingForEvent(event, bookings)`: Buchungen derselben Mannschaft am selben Tag (Rom-Zeit), die mit dem Termin überlappen.

**Akzeptanzkriterien:**
- [ ] Testfälle für jede Funktion grün (Normalfall, Grenzen Ende = Beginn, Puffer, geteilt, ganzes Feld mit/ohne Partnerhälfte).

**Übergabenotiz:**
src/features/fields/grid.ts: toMin/fromMin, occupied (Puffer), gridRange (Mo–Fr 15–21, Sa/So 8–21, erweitert), layoutField (Spuren bei geteilt), trainerMaxEnd, defaultFieldNeed, fieldNeedWarning (Partnerhälfte), bookingsForEvent.

---

### AP-3.3: Raster-Ansicht `/felder`

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-3.2

**Ziel & Kontext:**
Alle Angemeldeten sehen die Belegung wie im Excel: pro Tag eine Tabelle,
links Anlage + Platz, oben Uhrzeit (volle und halbe Stunden beschriftet),
15-Minuten-Kästchen; Buchungen als farbige Blöcke (Mannschaftsfarbe) mit
Mannschaftsname, davor graues Kästchen mit Kabinennummer; geteilte Plätze
halbiert; freigegebene freie Kästchen hell schraffiert; Sperren grau
gestreift; Spiele mit Rahmen und Kürzel MS/FS.

**Betroffene Dateien:**
- `src/features/fields/api.ts` (neu) – `useFields()`, `useBookings(from, to)`, `useWindows(from, to)`
- `src/features/fields/FieldsPage.tsx`, `DayGrid.tsx` (neu)
- `src/router.tsx` (ändern: `felder` statt Platzhalter)

**Vorgehen:**
Datumsnavigation (Tag zurück/vor, „Heute“, Datum wählen), am PC zusätzlich
„Woche“ (7 Tage untereinander). Handy: horizontal scrollbar, Platzspalte
fixiert. Tippen auf einen Block zeigt Details (Mannschaft, Zeit, Kabine,
Art, Notiz, verknüpfter Termin).

**Akzeptanzkriterien:**
- [ ] Seed-Buchungen erscheinen am richtigen Tag, Platz und in der richtigen Länge (1,5 h = 6 Kästchen + 1 graues).
- [ ] Bei 390 px bedienbar, Konsole ohne Fehler.
- [ ] Komponententest `DayGrid`: Buchung 17:00–18:30 überspannt 6 Spalten, Kabine davor.

**Übergabenotiz:**
FieldsPage (/felder, Tag/Woche, Datum per ?datum=), DayGrid (15-Min-Kästchen, graues Kabinen-Kästchen, Spuren bei geteilt, Freigaben schraffiert, Auto-Scroll zur ersten Belegung), api.ts, teamColors.ts. Breiter Inhaltsbereich (max-w-7xl).

---

### AP-3.4: Admin: buchen, teilen, freigeben im Raster

**Status:** ☑ erledigt
**Umfang:** L
**Modell:** opus
**Abhängigkeiten:** AP-3.3

**Ziel & Kontext:**
Der Admin bearbeitet die Einteilung direkt im Raster.

**Vorgehen:**
1. Modus-Umschalter (nur Admin): „Buchen“ / „Freigeben“.
2. Buchen: Klick auf ein Kästchen = Beginn, zweiter Klick = Ende
   (Vorschlag 6 Kästchen = 1,5 h); Dialog: Mannschaft, Art
   (Training/Spiel/Sperre/Sonstiges), Kabine, Puffer ja/nein, Notiz,
   Termin verknüpfen (Termine der Mannschaft an dem Tag) – bei Spiel
   Hinweis aus `fieldNeedWarning` mit Knopf „auch <Partnerhälfte> buchen“.
   Belegter Platz → Hinweis „Platz wird geteilt“.
3. Block anklicken → bearbeiten/löschen.
4. Freigeben: Kästchen-Bereich wählen → Fenster anlegen; Option
   „jede Woche bis <Datum>“; Freigabe entfernen.
5. „Woche kopieren“: alle Buchungen (und Freigaben) einer Woche in eine
   Zielwoche oder wöchentlich bis zu einem Enddatum kopieren; vorhandene
   Konflikte werden übersprungen und aufgelistet.

**Akzeptanzkriterien:**
- [ ] Admin bucht, teilt, löscht, gibt frei; Ansicht aktualisiert sofort.
- [ ] Spiel U13 auf KR Süd zeigt Warnung; „auch KR Nord buchen“ legt beide an.
- [ ] Woche kopieren erzeugt die erwarteten Buchungen.

**Übergabenotiz:**
Modus Ansehen/Buchen/Freigeben; BookingDialog (Art, Mannschaft, Platz, Beginn/Ende in Kästchen, Kabine, Puffer, Termin verknüpfen, Hinweis ganzes Feld + Partnerhälfte mitbuchen, Hinweis geteilt); Teilen über Details „Platz teilen“; WindowDialog (mehrere Plätze, wöchentlich bis); CopyWeekDialog (überspringt belegte/gleiche Einträge); Mannschaftsfarbe und Feldbedarf in Verwaltung › Mannschaften, Migration belegt beides vor.

---

### AP-3.5: Trainer buchen freigegebene Kästchen

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-3.3 (parallel zu AP-3.4 möglich, gemeinsamer Dialog → sequenziell)

**Vorgehen:**
Trainer sehen freigegebene freie Kästchen hervorgehoben; Klick → Dialog
mit eigener Mannschaft (bei mehreren Auswahl), Ende (Vorschlag 1,5 h, nur
so weit, wie frei und freigegeben), Kabine. Eigene Buchungen: Löschen.
Fehler der Datenbank („Platz bereits belegt“) verständlich anzeigen.

**Akzeptanzkriterien:**
- [ ] Trainer 1 bucht U11 in freigegebenem Fenster; außerhalb ist kein Kästchen anklickbar.
- [ ] Trainer 1 löscht eigene Buchung; bei fremden Buchungen kein Löschen.

**Übergabenotiz:**
Trainer: nur freigegebene, freie Kästchen klickbar (trainerMaxEnd), Ende begrenzt, eigene Buchungen löschen; fremde ohne Löschen.

---

### AP-3.6: Verknüpfung mit Terminen

**Status:** ☑ erledigt
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** AP-3.4

**Vorgehen:**
`AttendancePage` (Termin-Ansicht) zeigt einen Bereich „Feld“: Buchung über
`event_id` oder `bookingForEvent` → „Mortin · KR Süd · Kabine 2 · 17:00–18:30“
(bei geteilt „geteilt mit U13“); sonst „Noch kein Feld zugewiesen“. Link
in die Rasteransicht des Tages. Startseite „Heute“: Platz mit anzeigen.

**Akzeptanzkriterien:**
- [ ] Termin mit Buchung zeigt Platz und Kabine; ohne Buchung den Hinweis.

**Übergabenotiz:**
EventFieldInfo in AttendancePage (nur Heim/unbekannt): Platz, Zeit, Kabine, geteilt mit …, sonst „Noch kein Feld zugewiesen“; Link /felder?datum=. Startseite-Karte nicht erweitert (bewusst klein gehalten).

---

### AP-3.7: Übernahme der Hinrunde aus dem Gesamtplan (optional)

**Status:** ☐ offen
**Umfang:** L
**Modell:** opus
**Abhängigkeiten:** AP-3.4

**Ziel & Kontext:**
Admin-Import (im Browser, wie `/admin/import`) des Blatts „Hinrunde“ der
Excel „Gesamtplan“: Block je Datum (Spalte A Datum, Zeile mit „Uhrzeit“ und
Uhrzeiten ab Spalte E im 30-Minuten-Abstand, je 2 Spalten = 2 × 15 min),
darunter Zeilen je Platz (Spalte B Anlage, Spalte C Platz); belegte Zellen
tragen den Mannschaftsnamen (verbundene Zellen über die Dauer, auch über 2
Platzzeilen = ganzes Feld), das Kästchen davor die Kabinennummer.
Nur nach Bestätigung des Nutzers umsetzen. Echte Excel-Dateien nie ins Repo.

**Übergabenotiz:**

---

### AP-3.rev: Unabhängiges Review Phase 3

**Status:** ☑ erledigt
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** AP-3.1 bis AP-3.6 (inkl. Phasen-Integrationstest)

**Ziel & Kontext:**
Unabhängige Qualitätsprüfung der Phase 3 durch einen Agenten, der an
keiner Implementierung beteiligt war. Nur lesend – KEINE Datei verändern.

**Vorgehen:**
1. Jedes Implementierungs-AP gegen seine Akzeptanzkriterien prüfen.
2. Phasen-Endzustand (Abschnitt 6, Phase 3) und Regressionscheck Phasen 1–2.
3. Scope-Check gegen Abschnitt 2.
4. Sicherheits-Check: RLS der neuen Tabellen; Zeitzonenbehandlung in `occupancy.ts`; keine echten Daten im Repo.
5. Befunde mit Schweregrad, AP, Datei und Fundstelle in die Übergabenotiz.

**Akzeptanzkriterien:**
- [ ] Jedes Implementierungs-AP geprüft.
- [ ] Alle Befunde dokumentiert.
- [ ] Keine Datei verändert.

**Tests:**
- entfällt (Review-AP).

**Übergabenotiz:**
Review durch frischen Agenten: keine kritischen Befunde; mittlere Befunde (event_id fremder Mannschaft, Puffer abschaltbar, Woche kopieren ohne geteilte/über Enddatum) und mehrere geringe in AP-3.fix1 behoben; Befund 13 (Deadlock beim Doppelbuchen, Postgres bricht ab) akzeptiert.

---

### AP-3.doc: Dokumentation Phase 3 aktualisieren

**Status:** ☑ erledigt
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** AP-3.rev (und ggf. Korrektur-APs)

**Ziel & Kontext:**
`DOKUMENTATION.md` und `reference_file_map.md` auf den Stand nach Phase 3 bringen.

**Betroffene Dateien:**
- `DOKUMENTATION.md`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Übergabenotizen der Phase 3 durchgehen.
2. Abschnitte 3 (Anlagen, Plätze, Wochenplan, Ausnahmen), 4 (Feature `fields`, Belegungslogik), 6 (z. B. „Neue Anlage hinzufügen", „Saisonwechsel des Wochenplans"), 7 (Import-Anleitung) ergänzen.
3. Datei-Map abgleichen, „Stand"-Datum setzen.

**Akzeptanzkriterien:**
- [ ] Jede in Phase 3 neue/geänderte Datei hat eine aktuelle Zeile in der Datei-Map.
- [ ] Erweiterungspunkte decken die neue Funktionalität ab.
- [ ] Keine toten Verweise.

**Tests:**
- Stichprobe: zwei Zeilen der Datei-Map gegen echten Dateiinhalt prüfen.

**Übergabenotiz:**
DOKUMENTATION.md (Datenmodell, Rechte, Trigger, Feldeinteilung, offene Punkte) und reference_file_map.md aktualisiert.

---

### Phase 3b: Planungsassistent für Admins

Branch: `phase-3b-planung`

> **Nutzerwunsch 2026-12-20:** Ein Werkzeug, mit dem der Admin die Feldeinteilung für alle
> Mannschaften vornimmt:
> - wöchentlich zuerst festlegen, welche Plätze verfügbar/bespielbar sind;
> - Meisterschaftsspiele eintragen (später Import aus PDF-Spielplänen) und Kabinen verteilen:
>   Kabine 1 reserviert für die Erste Mannschaft, 2 und 3 für Heimmannschaften, 4 und 5 für Gäste;
> - Trainings eintragen: Mannschaft, Ort (Mortin/Moos), Trainingstage und Uhrzeit;
> - Mannschaften gleichmäßig auf die Plätze verteilen, sodass jede auf Natur- und Kunstrasen
>   trainiert (sofern bespielbar); vergangene Verteilungen berücksichtigen;
> - Prioritäten der Felder (KR Nord, KR Süd, Naturrasen Süd, Naturrasen Nord, Moos …);
> - Busplanung für Auswärtsspiele (3 Busse), verknüpft mit Kalender bzw. eigener Seite.
> Offene Rückfragen an den Nutzer (Annahmen in Klammern): Verfügbarkeit pro Tag (ja, Standard
> bespielbar); Training = ein Platz, in Mortin eine Hälfte (ja), automatisches Teilen (nein);
> Trainingskabinen automatisch (ja, 2–5); Busnamen/Plätze und Abfahrtsvorschlag (offen).

### AP-3b.1: Datenmodell Planung

**Status:** ☑ erledigt · **Umfang:** M · **Modell:** opus · **Abhängigkeiten:** Phase 3

**Vorgehen (TDD, pgTAP zuerst):**
- `fields` erweitern: `surface text not null check (surface in ('naturrasen','kunstrasen'))`
  (aus dem Namen vorbelegt), `priority int not null` (kleiner = zuerst; Vorbelegung KR Nord 10,
  KR Süd 20, NR Süd 30, NR Nord 40, Moos Kunstrasen 50, Moos Naturrasen 60).
- `field_unavailable(field_id, date, note, primary key (field_id, date))` – nicht bespielbar;
  Trigger `check_field_booking`: Buchung auf nicht bespielbarem Platz → Fehler (auch Admin).
- `team_training_slots(id, season_id, team_id, venue_id, weekday 1–7, start_time, end_time,
  cabin_auto boolean default true)` – feste Trainingszeiten; nur Admin schreibt, alle lesen.
- `field_bookings` erweitern: `cabin_guest text` (Gästekabine bei Heimspielen).
- `buses(id, name unique, seats int, sort_order)`; `bus_trips(id, bus_id, event_id; unique(bus_id, event_id),
  depart_at timestamptz, return_at timestamptz, note, check return_at > depart_at)`; Trigger:
  Überschneidung desselben Busses → Fehler. Lesen alle, schreiben Admin.
- Seed: 3 Busse (Platzhalternamen), Trainingszeiten der Seed-Mannschaften.

**Übergabenotiz:** Migration `20261220040000_planning.sql`: fields.surface/priority (+Trigger Belag aus Name), field_unavailable (check_field_booking lehnt ab, auch Admin), team_training_slots, field_bookings.cabin_guest, buses (3 Platzhalter 'Bus 1–3' per Migration, IDs 52000000-…), bus_trips (mehrere Busse pro Termin erlaubt, unique(bus_id,event_id), Überschneidungs-Trigger). Seed: Trainingszeiten U11/U13/Erste. Typen neu generiert.

### AP-3b.2: Verteil- und Kabinenlogik (reine Funktionen)

**Status:** ☑ erledigt · **Umfang:** L · **Modell:** opus · **Abhängigkeiten:** AP-3b.1

`src/features/planning/distribute.ts` + Tests:
- `planWeek({ monday, slots, fields, unavailable, bookings, history })` → Vorschlag je
  Trainingstermin: Platz (nur Plätze des gewählten Orts, bespielbar, frei inkl. Puffer), Kabine.
  Reihenfolge: Mannschaften mit wenigsten Alternativen zuerst; je Mannschaft der Belag bevorzugt,
  den sie in `history` (letzte 4 Wochen) seltener hatte; bei Gleichstand der Platz, auf dem die
  Mannschaft zuletzt am seltensten war; danach Feldpriorität. Ohne freien Platz → Eintrag mit
  Grund „kein Platz frei“.
- `assignCabins(games, existing)`: Erste Mannschaft → 1; Heim 2/3, Gast 4/5 – gleichzeitig
  laufende Spiele bekommen unterschiedliche Kabinen; Trainings 2–5 (nie 1 außer Erste).

**Übergabenotiz:** `src/features/planning/distribute.ts`: planWeek (Plätze nur am gewählten Ort, bespielbar, frei inkl. Puffer; wenigste Möglichkeiten zuerst; Belag seltener → Platz seltener → Priorität; vorhandene Buchung der Mannschaft wird übernommen; 'Kein Platz frei'), assignGameCabins (Erste 1, Heim 2/3, Gäste 4/5, je Ort, Kabine belegt bis 30 min nach Ende), cabinsOf. Trainings teilen keine Plätze automatisch.

### AP-3b.3: Seite `/planung` (Admin) – Schritt 1 Plätze, Schritt 2 Spiele, Schritt 3 Trainings

**Status:** ☑ erledigt · **Umfang:** L · **Modell:** sonnet · **Abhängigkeiten:** AP-3b.2

Wochenauswahl; Tab „Plätze“: Raster Platz × Tag mit Schaltern bespielbar/nicht; Tab „Spiele“:
Liste + Formular (Mannschaft, Datum, Anstoß, Dauer, Heim/Auswärts, Gegner, Ort) → legt Termin
(`events`, Typ Meisterschaft/Freundschaftsspiel) an, bei Heimspiel Buchung (ganzes Feld je
`field_need`) mit Kabinen; Tab „Trainings“: feste Trainingszeiten pflegen, „Woche planen“ zeigt
Vorschlag, „Übernehmen“ legt Buchungen an. Feld-Prioritäten unter Verwaltung › Plätze.

**Übergabenotiz:** Seite `/planung` (nur Admin, Karte 'Wochenplanung' in Verwaltung): Wochenwahl (?woche=, ?tab=). Tab Plätze: Raster Platz×Tag bespielbar/nicht (+ganze Woche), Reihenfolge per ↑↓ (priority 10,20,…). Tab Spiele: Spiele aller Mannschaften der Woche; 'Spiel eintragen' legt Termin + bei Heimspiel Buchung(en) (ganz = beide Hälften in Mortin) mit vorgeschlagenen Kabinen an; 'Platz zuweisen' für vorhandene Heimspiele; Auswärts → Link /busse. Tab Trainings: feste Trainingszeiten (mehrere Tage auf einmal), 'Woche planen' (planWeek, Vorgeschichte 4 Wochen), Vorschlag editierbar, 'übernehmen' bucht einzeln und meldet Fehler. Gästekabine in Felder-Raster, Details und Buchungsdialog. Erste Mannschaft = Name enthält Erste/1. Mannschaft/Kampf.

### AP-3b.4: Busplanung

**Status:** ☑ erledigt · **Umfang:** M · **Modell:** sonnet · **Abhängigkeiten:** AP-3b.1

Seite `/busse` (alle lesen, Admin bearbeitet): Auswärtsspiele der Woche, Bus zuordnen, Abfahrt/
Rückkehr; Konflikte sichtbar. Termin-Ansicht zeigt „Bus: … · Abfahrt …“; Kalender zeigt ein
Bus-Symbol.

**Übergabenotiz:** Seite `/busse` (Link in Mehr; alle lesen, Admin plant): Auswärtsspiele der Woche (events is_home=false, Spielarten), 'Bus zuordnen' (Vorschlag Abfahrt 90 min vor Anstoß, Rückkehr 3 h danach; belegte Busse gesperrt; mehrere Busse je Spiel), Bearbeiten/Entfernen, Wochenübersicht je Bus, 'Busse verwalten' (Name, Sitzplätze). `EventBusInfo` in der Termin-Ansicht bei Auswärtsspielen, Kalender zeigt 🚌. Hilfsfunktionen `src/features/buses/trips.ts`.

### AP-3b.5: Import Spielpläne aus PDF (später)

**Status:** ☐ offen · Nur nach Rückmeldung des Nutzers mit Beispiel-PDF (ohne echte
Personendaten im Repo).

### AP-3b.rev: Review Phase 3b

**Status:** ☑ erledigt · **Umfang:** M · **Modell:** opus · **Abhängigkeiten:** AP-3b.1 – AP-3b.4

Unabhängiges, nur lesendes Review wie in den anderen Phasen; Befunde beheben.

**Übergabenotiz:** Unabhängiges Review (nur lesend): nichts Kritisches. Behoben: Trigger leert cabin_guest bei Trainern; Sperrprüfung bei Updates nur bei Platz-/Tageswechsel; vorhandene Spiele werden als Heimspiel markiert und ends_at angepasst; Tabs mit key=Woche; Spieldatum auf die Woche begrenzt; planWeek meldet eigene Buchung auf gesperrtem Platz; Warnliste im Tab Plätze; /felder zeigt nicht bespielbare Plätze schraffiert und nicht buchbar; Platzauswahl im Vorschlag sperrt belegte/gesperrte/doppelte Plätze; Aufräumfehler gemeldet; mehr Query-Invalidierung; ungültiges ?woche= abgefangen; Kalender-Busfenster +1 Tag; Platzspalte sticky. Bewusst offen: Platzwechsel im Vorschlag berechnet die Kabine nicht neu.

### AP-3b.doc: Dokumentation Phase 3b

**Status:** ☑ erledigt · **Umfang:** S · **Modell:** sonnet · **Abhängigkeiten:** AP-3b.rev

`DOKUMENTATION.md` und `reference_file_map.md` auf den Stand von Phase 3b bringen.


---

**Übergabenotiz:** DOKUMENTATION.md (Datenmodell, Rechte, Trigger, Komponenten Wochenplanung/Busse, offene Annahmen) und reference_file_map.md ergänzt.

### Phase 4: Trainingsphilosophie und Trainingsinhalte

Branch: `phase-4-inhalte`

### AP-4.1: Datenmodell Inhalte und Medienablage

**Status:** ☐ offen
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** Phase 3 abgeschlossen

**Ziel & Kontext:**
Struktur für die Trainingsphilosophie (eine oder mehrere Textseiten) und
die Übungsdatenbank mit Kategorien (z. B. „1 gegen 1", „Überzahl",
„Torschussübungen"). Bilder/Skizzen/PDFs liegen in Supabase Storage.
Lesen: alle Angemeldeten. Schreiben: nur Admins (`public.is_admin()`).
Favoriten: jeder Trainer nur seine eigenen.

**Betroffene Dateien:**
- `supabase/migrations/<timestamp>_content.sql` (neu)
- `supabase/tests/004_content_rls.test.sql` (neu)
- `supabase/seed.sql` (ändern: 1 Philosophie-Seite, 4 Kategorien, 8 Beispielübungen mit Platzhaltertext)
- `src/lib/database.types.ts` (neu generieren)
- `reference_file_map.md` (ändern)

**Vorgehen (TDD):**
1. pgTAP-Tests zuerst, rot bestätigen, committen.
2. Migration:
   - `content_pages(id uuid pk, slug text unique not null, title text not null, body_md text not null default '', sort_order int default 0, updated_at timestamptz default now(), updated_by uuid references profiles)`.
   - `exercise_categories(id uuid pk, name text unique not null, slug text unique not null, description text, sort_order int default 0)`.
   - `exercises(id uuid pk, category_id uuid not null references exercise_categories on delete restrict, title text not null, summary text, description_md text not null default '', age_groups text[] not null default '{}', duration_min int, players_min int, players_max int, material text, media jsonb not null default '[]', video_url text, created_at timestamptz default now(), updated_at timestamptz default now())`.
     `media` = Liste `{ path: string, type: 'image' | 'pdf', caption?: string }`; `age_groups` Werte aus `U7`…`U19`, `Erwachsene`.
   - Volltextsuche: generierte Spalte `search tsvector` aus `title`, `summary`, `description_md` mit Konfiguration `german`, GIN-Index.
   - `exercise_favorites(profile_id uuid references profiles on delete cascade default auth.uid(), exercise_id uuid references exercises on delete cascade, primary key(profile_id, exercise_id))`.
   - Storage-Bucket `exercise-media` (privat). Storage-Policies: SELECT für `authenticated`; INSERT/UPDATE/DELETE nur `public.is_admin()`.
   - RLS: SELECT für `authenticated` auf allen Inhaltstabellen; Schreiben nur `is_admin()`; `exercise_favorites` alle Operationen nur `profile_id = auth.uid()`.

**Testfälle (pgTAP):**
- Trainer 1 liest Übungen → ok; legt Übung an → Fehler.
- Trainer 1 legt eigenen Favoriten an → ok; liest Favoriten von Trainer 2 → 0 Zeilen.
- Admin legt Kategorie und Übung an → ok.
- Volltextsuche `search @@ websearch_to_tsquery('german', 'Torschuss')` findet die Seed-Übung mit „Torschüsse" im Text.
- anon liest `exercises` → keine Zeilen.

**Akzeptanzkriterien:**
- [ ] pgTAP grün; `npx supabase db reset` läuft durch.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Siehe Testfälle.

**Übergabenotiz:**

---

### AP-4.2: Trainingsphilosophie anzeigen und pflegen

**Status:** ☐ offen
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** AP-4.1

**Ziel & Kontext:**
Die Trainingsphilosophie des Vereins wird als gut lesbare Seite unter
`/training/philosophie` angezeigt (Tabelle `content_pages`, Slug
`philosophie`; weitere Seiten mit eigenem Slug möglich). Admins bearbeiten
den Markdown-Text direkt in der App.

**Betroffene Dateien:**
- `src/components/ui/Markdown.tsx` (neu) – `react-markdown` + `remark-gfm`, `skipHtml`, Links mit `rel="noopener noreferrer"`
- `src/features/content/api.ts` (neu) – `useContentPage(slug)`, `useSaveContentPage()`
- `src/features/content/ContentPage.tsx` (neu) – `/training/seite/:slug`, Alias `/training/philosophie`
- `src/features/content/ContentEditor.tsx` (neu) – Textfeld + Vorschau (nur Admin)
- `src/features/training/TrainingHomePage.tsx` (neu) – `/training`: Kacheln „Philosophie" und „Übungen"
- `src/router.tsx`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Lesbare Typografie (max. ~70 Zeichen Zeilenlänge, Überschriften-Navigation bei langen Texten).
2. Editor mit Umschalter „Bearbeiten / Vorschau", Speichern setzt `updated_at`/`updated_by`.
3. Unter dem Text: „Zuletzt aktualisiert am …".

**Akzeptanzkriterien:**
- [ ] Seed-Philosophie erscheint formatiert (Überschriften, Listen, Tabellen).
- [ ] HTML im Markdown (z. B. `<script>`) wird nicht ausgeführt und nicht gerendert.
- [ ] Admin speichert Änderung; Trainer sieht sie nach Neuladen; Trainer sieht keinen Bearbeiten-Knopf.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Komponententest `Markdown`: `<script>alert(1)</script>` erscheint nicht im DOM; `# Titel` wird `<h1>`.

**Übergabenotiz:**

---

### AP-4.3: Übungsliste mit Kategorien, Suche und Filter

**Status:** ☐ offen
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-4.1 (kann parallel zu AP-4.2 laufen, gemeinsame Datei nur `src/router.tsx` – Änderungen dort nacheinander mergen)

**Ziel & Kontext:**
Trainer finden Übungen schnell: nach Kategorie, Altersstufe, Spielerzahl,
Dauer und per Freitextsuche (Spalte `exercises.search`, AP-4.1).

**Betroffene Dateien:**
- `src/features/exercises/api.ts` (neu) – `useCategories()`, `useExercises(filter: ExerciseFilter)`
- `src/features/exercises/ExerciseListPage.tsx` (neu) – `/training/uebungen`, Query-Parameter `kategorie`, `alter`, `spieler`, `q`
- `src/features/exercises/ExerciseCard.tsx`, `FilterBar.tsx` (neu)
- `src/features/exercises/filter.ts` + Test (neu) – `filterToQueryParams()`, `queryParamsToFilter()`
- `src/router.tsx`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Kategorien als horizontale Chips (am Handy scrollbar), „Alle" zuerst.
2. Filter: Altersstufe (Mehrfachauswahl), Spielerzahl (Zahl; Übung passt,
   wenn `players_min <= n <= players_max` oder Grenzen leer), Suchfeld
   (Supabase `.textSearch('search', q, { type: 'websearch', config: 'german' })`).
3. Filter im URL-Query halten, damit Links teilbar sind.
4. Karten: Titel, Kategorie, Kurzbeschreibung, Altersstufen, Dauer, Spielerzahl, Favoriten-Stern.

**Akzeptanzkriterien:**
- [ ] Klickpfad: Kategorie „Überzahl" wählen → nur deren Übungen; Suche „Torschuss" → passende Übung.
- [ ] Neuladen mit Filter in der URL stellt den Filter wieder her.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest: Hin- und Rückumwandlung Filter ↔ Query-Parameter (leer, alle Felder, Sonderzeichen in `q`).

**Übergabenotiz:**

---

### AP-4.4: Übungsdetail mit Medien und Favoriten

**Status:** ☐ offen
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-4.3

**Ziel & Kontext:**
Detailseite einer Übung mit Beschreibung (Markdown via
`src/components/ui/Markdown.tsx` aus AP-4.2), Bildern/Skizzen/PDFs aus
dem privaten Bucket `exercise-media` und optionalem Video-Link.
Favoriten (Tabelle `exercise_favorites`) für schnellen Zugriff am Platz.

**Betroffene Dateien:**
- `src/features/exercises/ExerciseDetailPage.tsx` (neu) – `/training/uebungen/:id`
- `src/features/exercises/MediaGallery.tsx` (neu) – signierte URLs (`createSignedUrl`, 1 Stunde)
- `src/features/exercises/api.ts` (ändern) – `useExercise(id)`, `useFavorites()`, `useToggleFavorite()`
- `src/features/exercises/FavoritesPage.tsx` (neu) – `/training/favoriten`
- `src/router.tsx`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Kopf: Titel, Kategorie, Eckdaten (Dauer, Spielerzahl, Altersstufen, Material).
2. Galerie: Bilder antippen → Vollbild; PDFs als Link „PDF öffnen".
3. Video-Link nur als externer Link (kein Einbetten, keine Drittanbieter-Cookies).
4. Favoriten-Stern auf Detail und Karte; Favoritenseite mit Liste.

**Akzeptanzkriterien:**
- [ ] Seed-Übung mit Bild zeigt das Bild; URL ohne Anmeldung (z. B. im privaten Fenster) liefert nach Ablauf bzw. ohne Signatur keinen Zugriff.
- [ ] Favorit setzen/entfernen wirkt sofort und bleibt nach Neuladen.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Komponententest Favoriten-Stern mit gemockter Mutation (an/aus).
- Manuell: Klickpfade bei 390 px.

**Übergabenotiz:**

---

### AP-4.5: Verwaltung: Kategorien und Übungen pflegen

**Status:** ☐ offen
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-4.4

**Ziel & Kontext:**
Der Admin legt Kategorien an und erstellt/bearbeitet Übungen inklusive
Bild- und PDF-Upload in den Bucket `exercise-media` (Pfad
`<exercise_id>/<uuid>.<ext>`).

**Betroffene Dateien:**
- `src/features/admin/CategoriesAdmin.tsx` (neu)
- `src/features/admin/ExerciseEditor.tsx` (neu) – `/admin/uebungen/neu`, `/admin/uebungen/:id`
- `src/features/admin/uploadMedia.ts` + Test (neu) – Validierung `validateUpload(file: { type: string; size: number }): string | null`
- `src/features/admin/AdminPage.tsx`, `src/router.tsx`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Kategorien: anlegen, umbenennen, sortieren; Löschen nur, wenn keine Übungen zugeordnet sind (sonst Hinweis).
2. Übungseditor: alle Felder aus `exercises` (AP-4.1), Markdown mit Vorschau, Uploads (JPEG, PNG, WebP, PDF; max. 10 MB), Reihenfolge und Bildunterschrift der Medien; Bilder vor dem Upload im Browser auf max. 1600 px Kantenlänge verkleinern.
3. Beim Löschen einer Übung auch ihre Dateien im Bucket löschen.

**Akzeptanzkriterien:**
- [ ] Admin legt Übung mit 2 Bildern und 1 PDF an; sie erscheint in Liste und Detail.
- [ ] Datei > 10 MB oder `.exe` wird mit verständlicher Meldung abgelehnt.
- [ ] Trainer 1 erreicht den Editor nicht; ein direkter Upload-Versuch mit Trainer-Sitzung scheitert (Storage-Policy).
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest `validateUpload`: gültiges JPEG, zu groß, falscher Typ.

**Übergabenotiz:**

---

### AP-4.6: Übernahme der gelieferten Philosophie und Übungen

**Status:** ☐ offen (blockiert, bis der Nutzer die Inhalte liefert)
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** AP-4.5; Inhalte vom Nutzer (Datei zur Trainingsphilosophie, Übungssammlung)

**Ziel & Kontext:**
Der Verein liefert die Trainingsphilosophie als Datei und die
Übungsinhalte, sortiert nach Kategorien. Format ist noch unbekannt
(z. B. Word, PDF, Excel, Bilder). Ziel: Inhalte vollständig und sauber
in `content_pages` und `exercises` übernehmen.

**Betroffene Dateien:**
- `scripts/import/importContent.ts` (neu, falls ein Skript sinnvoll ist)
- `reference_file_map.md` (ändern)
- Die gelieferten Dateien selbst liegen nur in `data/` (nicht committen).

**Vorgehen:**
1. Gelieferte Dateien sichten; Zuordnung zu Feldern (`title`, `summary`, `description_md`, Altersstufen, Spielerzahl, Dauer, Material, Medien) als Tabelle in der Übergabenotiz vorschlagen und vom Nutzer bestätigen lassen, bevor importiert wird.
2. Philosophie in Markdown umwandeln (Überschriften, Listen erhalten).
3. Übungen per Skript oder über den Admin-Editor (AP-4.5) einpflegen; Medien hochladen.
4. Stichprobe von 5 Übungen gemeinsam mit dem Nutzer prüfen.

**Akzeptanzkriterien:**
- [ ] Alle gelieferten Kategorien und Übungen sind in der App (Anzahl in Übergabenotiz).
- [ ] Philosophie vollständig, Formatierung lesbar am Handy.
- [ ] Nutzer hat die Stichprobe bestätigt.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Zählung Quelle vs. DB; Stichprobe.

**Übergabenotiz:**

---

### AP-4.rev: Unabhängiges Review Phase 4

**Status:** ☐ offen
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** AP-4.1 bis AP-4.5 (AP-4.6 darf bei fehlenden Inhalten noch offen sein; dann Kurz-Review nach AP-4.6 nachholen)

**Ziel & Kontext:**
Unabhängige Qualitätsprüfung der Phase 4 durch einen Agenten, der an
keiner Implementierung beteiligt war. Nur lesend – KEINE Datei verändern.

**Vorgehen:**
1. Jedes Implementierungs-AP gegen seine Akzeptanzkriterien prüfen.
2. Phasen-Endzustand (Abschnitt 6, Phase 4) und Regressionscheck Phasen 1–3.
3. Scope-Check gegen Abschnitt 2.
4. Sicherheits-Check: Markdown rendert kein HTML; Storage-Bucket privat mit korrekten Policies; Upload-Validierung; Favoriten-RLS.
5. Befunde mit Schweregrad, AP, Datei und Fundstelle in die Übergabenotiz.

**Akzeptanzkriterien:**
- [ ] Jedes Implementierungs-AP geprüft.
- [ ] Alle Befunde dokumentiert.
- [ ] Keine Datei verändert.

**Tests:**
- entfällt (Review-AP).

**Übergabenotiz:**

---

### AP-4.doc: Dokumentation Phase 4 aktualisieren

**Status:** ☐ offen
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** AP-4.rev (und ggf. Korrektur-APs)

**Ziel & Kontext:**
`DOKUMENTATION.md` und `reference_file_map.md` auf den Stand nach Phase 4 bringen.

**Betroffene Dateien:**
- `DOKUMENTATION.md`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Übergabenotizen der Phase 4 durchgehen.
2. Abschnitte 3 (Inhalte, Storage), 4 (Features `content`, `exercises`), 6 (z. B. „Neue Kategorie", „Neues Übungsfeld hinzufügen", „Trainingsplanung später anbauen") ergänzen.
3. Datei-Map abgleichen, „Stand"-Datum setzen.

**Akzeptanzkriterien:**
- [ ] Jede in Phase 4 neue/geänderte Datei hat eine aktuelle Zeile in der Datei-Map.
- [ ] Erweiterungspunkte decken die neue Funktionalität ab.
- [ ] Keine toten Verweise.

**Tests:**
- Stichprobe: zwei Zeilen der Datei-Map gegen echten Dateiinhalt prüfen.

**Übergabenotiz:**

---

### Phase 5: Feinschliff und Einführung

Branch: `phase-5-einfuehrung`

### AP-5.1: Offline-Lesen der zuletzt geladenen Daten

**Status:** ☐ offen
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** Phase 4 abgeschlossen (AP-4.6 darf offen sein)

**Ziel & Kontext:**
Auf dem Sportplatz ist der Empfang oft schlecht. Zuletzt geladene Daten
(Spielerlisten, Termine, Feldeinteilung, Übungen, Philosophie) sollen
offline lesbar sein. Schreiben (Anwesenheit) offline ist NICHT Ziel;
stattdessen klarer Hinweis.

**Betroffene Dateien:**
- `src/lib/queryClient.ts` (neu oder ändern) – TanStack Query mit `@tanstack/query-sync-storage-persister` bzw. IndexedDB-Persister (`idb-keyval`), `maxAge` 7 Tage
- `src/components/layout/OfflineBanner.tsx` (neu)
- `vite.config.ts` (ändern: Workbox-Laufzeit-Cache für Bilder aus Storage, `CacheFirst`, max. 200 Einträge, 30 Tage)
- `src/features/auth/AuthProvider.tsx` (ändern: beim Abmelden persistierten Cache löschen)
- `reference_file_map.md` (ändern)

**Vorgehen:**
1. Query-Cache persistieren; beim Start aus dem Speicher laden.
2. `OfflineBanner` bei `navigator.onLine === false`: „Offline – du siehst den zuletzt geladenen Stand."
3. Schreibende Knöpfe (z. B. Anwesenheit) offline deaktivieren mit Hinweis.
4. Beim Abmelden alle gespeicherten Daten löschen (Datenschutz auf geteilten Geräten).

**Akzeptanzkriterien:**
- [ ] Klickpfad: Seiten online öffnen, DevTools → Network „Offline", App neu laden → Inhalte sichtbar, Banner sichtbar.
- [ ] Anwesenheitsknöpfe offline deaktiviert.
- [ ] Nach Abmelden ist IndexedDB/LocalStorage der App leer (DevTools → Application).
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest: Abmelden ruft das Löschen des Persisters auf (gemockt).
- Manuell: Klickpfad oben.

**Übergabenotiz:**

---

### AP-5.2: Installationshinweis für iPhone und Android

**Status:** ☐ offen
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** Phase 4 abgeschlossen (parallel zu AP-5.1 möglich; berührt andere Dateien)

**Ziel & Kontext:**
Viele Trainer kennen PWAs nicht. Ein Hinweis zeigt, wie man die App auf
den Homescreen legt.

**Betroffene Dateien:**
- `src/components/layout/InstallHint.tsx` (neu)
- `src/lib/platform.ts` + Test (neu) – `detectPlatform(userAgent: string, isStandalone: boolean): 'ios' | 'android' | 'desktop' | 'installed'`
- `src/pages/MorePage.tsx` (ändern: Eintrag „App installieren")
- `reference_file_map.md` (ändern)

**Vorgehen:**
1. Android/Chrome: Event `beforeinstallprompt` abfangen, Knopf „App installieren".
2. iOS Safari: Anleitung mit Teilen-Symbol → „Zum Home-Bildschirm".
3. Hinweis einmalig auf der Startseite (schließbar, Merker in `localStorage`), dauerhaft unter „Mehr".
4. In installierter App (standalone) nicht anzeigen.

**Akzeptanzkriterien:**
- [ ] Hinweis erscheint im mobilen Browser, nicht in der installierten App.
- [ ] Nach Schließen erscheint er auf der Startseite nicht erneut.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Vitest `detectPlatform` mit je einem iPhone-, Android-, Desktop-User-Agent und `isStandalone = true`.

**Übergabenotiz:**

---

### AP-5.3: Datenschutzhinweis und Impressum

**Status:** ☐ offen
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** Phase 4 abgeschlossen

**Ziel & Kontext:**
Die App verarbeitet Daten Minderjähriger (Name, Geburtsdatum,
Anwesenheit). Es braucht eine Datenschutzseite und ein Impressum, die
ohne Anmeldung erreichbar sind. Den Rechtstext liefert der Verein; dieses
AP baut Seiten und Platzhalter und listet die technischen Fakten für den
Text.

**Betroffene Dateien:**
- `src/pages/PrivacyPage.tsx`, `src/pages/ImprintPage.tsx` (neu) – `/datenschutz`, `/impressum`, öffentlich
- `src/features/auth/LoginPage.tsx`, `src/pages/MorePage.tsx` (ändern: Links)
- `docs/datenschutz-fakten.md` (neu) – technische Fakten für den Verein
- `src/router.tsx`, `reference_file_map.md` (ändern)

**Vorgehen:**
1. Seiten zeigen Inhalt aus `content_pages` mit Slug `datenschutz` bzw. `impressum` (öffentlich lesbar machen: neue Migration, die genau für diese zwei Slugs SELECT für `anon` erlaubt; pgTAP-Test dafür).
2. `docs/datenschutz-fakten.md`: welche Daten, Zweck, Speicherort (Supabase, Frankfurt), Hosting (Cloudflare), Zugriffsberechtigte, Löschkonzept (Spieler inaktiv/löschen, Saisonende), keine Tracker, keine Cookies außer Sitzung.

**Akzeptanzkriterien:**
- [ ] `/datenschutz` und `/impressum` ohne Anmeldung erreichbar; alle anderen Inhalte weiterhin nicht.
- [ ] pgTAP: anon liest `content_pages` mit Slug `philosophie` → 0 Zeilen; `datenschutz` → 1 Zeile.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Siehe Akzeptanzkriterien.

**Übergabenotiz:**

---

### AP-5.4: Pilottest-Checkliste und Qualitätsprüfung

**Status:** ☐ offen
**Umfang:** M
**Modell:** sonnet
**Abhängigkeiten:** AP-5.1, AP-5.2, AP-5.3

**Ziel & Kontext:**
Vor der Einladung aller Trainer testen 2–3 Trainer die App eine Woche
lang. Dieses AP erstellt die Testcheckliste, prüft Leistung und
Barrierefreiheit und behebt kleine Mängel (≤ 1 Stunde je Mangel; größere
werden als Korrektur-APs angelegt).

**Betroffene Dateien:**
- `docs/pilottest.md` (neu) – Checkliste für Pilot-Trainer (Anmelden, App installieren, Anwesenheit erfassen, Feldeinteilung, Übung suchen, Offline) mit Feld für Rückmeldungen
- `docs/einladung-trainer.md` (neu) – kurzer Text für die Einladungs-E-Mail/WhatsApp an alle Trainer
- beliebige Dateien für kleine Korrekturen (in Übergabenotiz auflisten)
- `reference_file_map.md` (ändern)

**Vorgehen:**
1. Lighthouse (mobil) auf Start, Anwesenheit, Felder, Übungen: Performance ≥ 80, Barrierefreiheit ≥ 90, Best Practices ≥ 90.
2. Tastaturbedienung und Kontraste prüfen; fehlende `aria-label` an Icon-Knöpfen ergänzen.
3. Checkliste und Einladungstext schreiben.

**Akzeptanzkriterien:**
- [ ] Lighthouse-Werte erreicht (Ergebnisse in Übergabenotiz).
- [ ] `docs/pilottest.md` und `docs/einladung-trainer.md` vorhanden.
- [ ] Datei-Map aktualisiert.

**Tests:**
- Lighthouse wie oben; Regression aller Klickpfade der Phasen 1–4 (Stichprobe je Phase).

**Übergabenotiz:**

---

### AP-5.rev: Unabhängiges Review Phase 5 und Gesamtprojekt

**Status:** ☐ offen
**Umfang:** M
**Modell:** opus
**Abhängigkeiten:** AP-5.1 bis AP-5.4 (inkl. Phasen-Integrationstest)

**Ziel & Kontext:**
Unabhängige Qualitätsprüfung der Phase 5 und abschließender Gesamtcheck
vor dem Start mit allen Trainern. Nur lesend – KEINE Datei verändern.

**Vorgehen:**
1. Jedes Implementierungs-AP der Phase 5 gegen seine Akzeptanzkriterien prüfen.
2. Gesamt-Endzustand: alle Zeilen der Phasenübersicht (Abschnitt 6) erfüllt.
3. Scope-Check gegen Abschnitt 2.
4. Sicherheits-Gesamtcheck: alle Tabellen mit RLS, `anon` nur für Datenschutz/Impressum; keine Secrets und keine echten Personendaten im Repo; Offline-Cache wird beim Abmelden gelöscht.
5. Befunde mit Schweregrad, AP, Datei und Fundstelle in die Übergabenotiz.

**Akzeptanzkriterien:**
- [ ] Jedes Implementierungs-AP geprüft.
- [ ] Alle Befunde dokumentiert.
- [ ] Keine Datei verändert.

**Tests:**
- entfällt (Review-AP).

**Übergabenotiz:**

---

### AP-5.doc: Abschlussdokumentation Version 1

**Status:** ☐ offen
**Umfang:** S
**Modell:** sonnet
**Abhängigkeiten:** AP-5.rev (und ggf. Korrektur-APs)

**Ziel & Kontext:**
`DOKUMENTATION.md` und `reference_file_map.md` auf den Endstand von
Version 1 bringen; Grundlage für spätere Erweiterungen (z. B.
Spieler-/Eltern-Zugang, Trainingsplanung).

**Betroffene Dateien:**
- `DOKUMENTATION.md`, `reference_file_map.md`, `README.md` (ändern)

**Vorgehen:**
1. Übergabenotizen der Phase 5 durchgehen.
2. Abschnitte 4, 6, 7 ergänzen (Offline, Installation, Datenschutzseiten, Betrieb: Saisonwechsel, Trainer hinzufügen/entfernen, Backup einspielen).
3. Abschnitt 8 „Offene Punkte": alle Nicht-Ziele und gesammelten Ideen aus Übergabenotizen.
4. Datei-Map abgleichen, „Stand"-Datum setzen.

**Akzeptanzkriterien:**
- [ ] Jede Datei des Projekts (außer Sammelzeilen) hat eine aktuelle Zeile in der Datei-Map.
- [ ] Erweiterungspunkte decken alle Module ab.
- [ ] Keine toten Verweise.

**Tests:**
- Stichprobe: drei Zeilen der Datei-Map gegen echten Dateiinhalt prüfen.

**Übergabenotiz:**

## 8. Status

Wird während der Ausführung gepflegt. Legende: ☐ offen · ◐ in Arbeit · ☑ erledigt · ✗ blockiert

| AP | Titel | Modell | Status | Abhängig von | Parallel mit | Notiz |
|---|---|---|---|---|---|---|
| AP-1.1 | Projektgerüst und Werkzeuge | sonnet | ☑ | – | – | |
| AP-1.2 | Supabase-Projekte und Client (Nutzer-Schritt) | sonnet | ☑ | AP-1.1 | – | Projekte vereinsapp / vereinsapp-dev angelegt |
| AP-1.3 | Datenmodell Basis mit RLS | opus | ☑ | AP-1.2 | AP-1.7 | |
| AP-1.4 | Anmeldung und Sitzung | opus | ☑ | AP-1.3 | AP-1.7 | |
| AP-1.5 | App-Rahmen, Navigation, PWA | sonnet | ☑ | AP-1.4 | AP-1.7 | |
| AP-1.6 | Verwaltung: Trainer, Saison, Mannschaften | opus | ☑ | AP-1.5 | AP-1.7 | |
| AP-1.7 | CI, Deployment, Datensicherung (Nutzer-Schritt) | sonnet | ☑ | AP-1.1, AP-1.2 | AP-1.3 – AP-1.6 | Secrets vom Nutzer eingetragen |
| AP-1.8 | Startseite und Spielerliste | sonnet | ☑ | AP-1.6 | – | |
| AP-1.rev | Review Phase 1 | opus | ☑ | AP-1.1 – AP-1.8 | – | keine kritischen Befunde; AP-1.fix1 |
| AP-1.fix1 | Review-Befunde Phase 1 beheben | opus | ☑ | AP-1.rev | – | |
| AP-1.doc | Doku Phase 1 | sonnet | ☑ | AP-1.rev | – |  |
| AP-2.1 | Datenmodell Termine und Anwesenheit | opus | ☑ | Phase 1 | – | |
| AP-2.2 | Termine und Trainingsserien | sonnet | ☑ | AP-2.1 | AP-2.6 | |
| AP-2.3 | Anwesenheit am Handy erfassen | sonnet | ☑ | AP-2.2 | AP-2.6 | |
| AP-2.4 | Auswertung und Leseansicht | sonnet | ☑ | AP-2.3 | AP-2.6 | |
| AP-2.5 | Export nach Excel | sonnet | ☑ | AP-2.4 | AP-2.6 | |
| AP-2.6 | Spielerlisten-Import (Admin, in der App) | sonnet | ☑ | AP-2.1, AP-2.5 | AP-2.7 | |
| AP-2.7 | Spielerkarte, Notizen, Co-Trainer/Betreuer | sonnet | ☑ | AP-2.1 | AP-2.2 – AP-2.6 | |
| AP-2.rev | Review Phase 2 | opus | ☑ | AP-2.1 – AP-2.7 | – | keine kritischen Befunde; AP-2.fix1 |
| AP-2.fix1 | Review-Befunde Phase 2 beheben | opus | ☑ | AP-2.rev | – | |
| AP-2.doc | Doku Phase 2 | sonnet | ☑ | AP-2.rev | – | |
| AP-3.1 | Datenmodell Plätze, Buchungen, Freigaben | opus | ☑ | Phase 2 | – | |
| AP-3.2 | Raster-Logik | sonnet | ☑ | AP-3.1 | – | |
| AP-3.3 | Raster-Ansicht /felder | sonnet | ☑ | AP-3.2 | – | |
| AP-3.4 | Admin bucht, teilt, gibt frei | opus | ☑ | AP-3.3 | – | |
| AP-3.5 | Trainer buchen Freigaben | sonnet | ☑ | AP-3.3 | – | |
| AP-3.6 | Verknüpfung mit Terminen | sonnet | ☑ | AP-3.4 | – | |
| AP-3.7 | Import Hinrunde (optional) | opus | ☐ | AP-3.4 | – | |
| AP-3.rev | Review Phase 3 | opus | ☑ | AP-3.1 – AP-3.7 | – | |
| AP-3.doc | Doku Phase 3 | sonnet | ☑ | AP-3.rev | – | |
| AP-3b.1 | Datenmodell Planung | opus | ☑ | Phase 3 | – | |
| AP-3b.2 | Verteil- und Kabinenlogik | opus | ☑ | AP-3b.1 | AP-3b.4 | |
| AP-3b.3 | Seite /planung | sonnet | ☑ | AP-3b.2 | – | |
| AP-3b.4 | Busplanung | sonnet | ☑ | AP-3b.1 | AP-3b.2 | |
| AP-3b.5 | PDF-Import Spielpläne (später) | opus | ☐ | AP-3b.3 | – | |
| AP-3b.rev | Review Phase 3b | opus | ☑ | AP-3b.1 – AP-3b.4 | – | |
| AP-3b.doc | Doku Phase 3b | sonnet | ☑ | AP-3b.rev | – | |
| AP-4.1 | Datenmodell Inhalte und Medien | opus | ☐ | Phase 3 | – | |
| AP-4.2 | Trainingsphilosophie | sonnet | ☐ | AP-4.1 | AP-4.3 | |
| AP-4.3 | Übungsliste, Suche, Filter | sonnet | ☐ | AP-4.1 | AP-4.2 | |
| AP-4.4 | Übungsdetail und Favoriten | sonnet | ☐ | AP-4.3 | – | |
| AP-4.5 | Verwaltung Kategorien und Übungen | sonnet | ☐ | AP-4.4 | – | |
| AP-4.6 | Übernahme gelieferter Inhalte | opus | ✗ | AP-4.5 | – | wartet auf Inhalte vom Verein |
| AP-4.rev | Review Phase 4 | opus | ☐ | AP-4.1 – AP-4.5 | – | |
| AP-4.doc | Doku Phase 4 | sonnet | ☐ | AP-4.rev | – | |
| AP-5.1 | Offline-Lesen | opus | ☐ | Phase 4 | AP-5.2 | |
| AP-5.2 | Installationshinweis | sonnet | ☐ | Phase 4 | AP-5.1, AP-5.3 | |
| AP-5.3 | Datenschutz und Impressum | sonnet | ☐ | Phase 4 | AP-5.2 | |
| AP-5.4 | Pilottest und Qualitätsprüfung | sonnet | ☐ | AP-5.1, AP-5.2, AP-5.3 | – | |
| AP-5.rev | Review Phase 5 und Gesamt | opus | ☐ | AP-5.1 – AP-5.4 | – | |
| AP-5.doc | Abschlussdokumentation | sonnet | ☐ | AP-5.rev | – | |

## 9. Testprotokoll

Wird während der Ausführung gepflegt. Ein Eintrag pro abgeschlossenem AP und pro Phasenabschluss.

| Datum | AP / Phase | Getestet | Ergebnis | Getestet von |
|---|---|---|---|---|
| 2026-12-19 | AP-1.1 | lint, typecheck, test, build, check-ignore | bestanden | Claude |
| 2026-12-19 | AP-1.2 | lokale Instanz, Client, Env-Prüfung | bestanden | Claude |
| 2026-12-19 | AP-1.3 | pgTAP 21 Tests, db reset, Login per API | bestanden | Claude |
| 2026-12-19 | AP-1.4 | Vitest 12 Tests, lint, typecheck, build | bestanden (Klickpfade offen, siehe Notiz) | Claude |
| 2026-12-19 | AP-1.5 | Vitest 15 Tests, Build mit Manifest + Service Worker | bestanden (Browser-Prüfung nach Deployment) | Claude |
| 2026-12-19 | AP-1.6 | Vitest 21, Function per HTTP (401/403/400/200), supabase-js invoke, RLS team_trainers | bestanden | Claude |
| 2026-12-19 | AP-1.7 | CI auf GitHub (check + database) | bestanden | GitHub Actions |
| 2026-12-19 | AP-1.8 | Vitest 30 Tests, lint, typecheck, build | bestanden (Browser-Klickpfade nach Deployment) | Claude |
| 2026-12-19 | Phase 1 Integration + Regression | Playwright lokal: Weiterleitung ohne Login, Login-Fehler, Admin-Seiten, Spieler anlegen, Abmelden, Passwort vergessen | bestanden (lokal; Produktion erst nach Admin-Login durch Nutzer) | Claude |
| 2026-12-19 | AP-1.rev | Review-Bericht, lint/typecheck/test/build | 0 kritisch, 4 mittel, 8 gering | Review-Agent |
| 2026-12-19 | AP-1.fix1 | pgTAP 25, Vitest 30, Function lokal 401/403/200 | bestanden | Claude |
| 2026-12-19 | AP-1.doc | Stichprobe Datei-Map | bestanden | Claude |
| 2026-12-19 | AP-2.1 | pgTAP 58 (22 + 11 neu), db reset, Vitest 30, lint, typecheck | bestanden | Claude |
| 2026-12-19 | AP-2.2 | Vitest (zonedTime 4, recurrence 5, seriesEdit 2), Playwright-Klickpfad 390 px | bestanden | Claude |
| 2026-12-19 | AP-2.3 | Vitest toggleStatus 4, AttendancePage 3; Playwright 390 px | bestanden | Claude |
| 2026-12-19 | AP-2.4 | Vitest matrixStats 3; Playwright: U13 Auswertung/Matrix als Trainer 1, 390 px ohne Seiten-Scroll | bestanden | Claude |
| 2026-12-19 | AP-2.5 | Vitest exportXlsx 4; Download per Playwright, Datei mit openpyxl gelesen; Build-Chunks geprüft | bestanden | Claude |
| 2026-12-19 | AP-2.6 | Vitest Parser 7, planImport 2; Playwright-Klickpfad Admin/Trainer; DB-Prüfung C/VC | bestanden | Claude |
| 2026-12-19 | AP-2.7 | Vitest groupSquad, PlayerNotes 2; Playwright-Klickpfad 390 px | bestanden | Claude |
| 2026-12-19 | Phase 2 Integration + Regression | db reset; pgTAP 58; Vitest 67; lint, typecheck, build; Playwright: Anwesenheit (Reload-Stand), Serie anlegen/„alle folgenden“ löschen, Leseansicht U13, Auswertung/Matrix, Excel-Download, Admin-Import inkl. Dubletten, Notizen, Co-Trainer/Betreuer; Phase-1-Regression | bestanden | Claude |
| 2026-12-19 | AP-2.rev | Review-Bericht, lint/typecheck/Vitest/pgTAP | 0 kritisch, 1 mittel, 4 gering | Review-Agent |
| 2026-12-19 | AP-2.fix1 | pgTAP 61, Vitest 67, Auswertung mit 2149 Einträgen | bestanden | Claude |
| 2026-12-19 | AP-2.doc | Stichprobe Datei-Map (2 Zeilen) | bestanden | Claude |
| 2026-12-19 | Nachbesserung Phase 2 (Nutzerwunsch) | Spieler löschen, Termine blättern, Gesundheitsdaten-Hinweis entfernt; Vitest 68, Playwright | bestanden | Claude |
| 2026-12-19 | Nachbesserung Phase 2: Kennzahlen (Nutzerwunsch) | Vitest 75 (teamKpis 6), Playwright Auswertung U13 | bestanden | Claude |
| 2026-12-19 | Wünsche: Alle entmarkieren, Import alter Listen (auch frühere Saison, ergänzt Termine), Kalender-Reiter | Vitest 81, oxlint, Playwright: Import U11 zweimal (keine Duplikate, Einträge unverändert), Import Saison 2025/26, Kalender 390 px und PC, Umschalten Alle anwesend/entmarkieren | bestanden | Claude |
| 2026-12-19 | Knopf „Alle entmarkieren“ heißt jetzt „Alle abwesend“ (Nutzerwunsch) | Vitest, oxlint, tsc | bestanden | Claude |
| 2026-12-19 | Kalender: Termine bearbeiten/löschen in der Tagesliste (Nutzerwunsch) | oxlint, tsc, Vitest, Playwright 390 px: Knopf nur bei U11, Uhrzeit geändert, Termin gelöscht | bestanden | Claude |
| 2026-12-19 | Import Vereinsliste (A Nachname, B Vorname, C Mannschaft, D Geburtsdatum) (Nutzerwunsch) | Vitest 86 (rosterImport 5), oxlint, tsc, Playwright Admin: neu/vorhanden/doppelt/fehlende Mannschaft, Mannschaft U15 angelegt | bestanden | Claude |
| 2026-12-19 | Phase 3 Integration + Regression (inkl. AP-3.fix1 nach Review) | pgTAP 88, Vitest 102, oxlint, tsc, Build; Playwright: Admin bucht/teilt/gibt frei/kopiert Woche, Trainer bucht in Freigabe und löscht, Termin zeigt Feld, Regression Phasen 1–2 | bestanden | Claude |
| 2026-12-20 | Spielberichte (Ergebnis + Bericht im Spiel-Termin, Seite Spielberichte) und Feld-Raster: volle Platznamen, Wochenende ab 9 Uhr, Anlagen beim Scrollen sichtbar (Nutzerwünsche) | pgTAP 95, Vitest 105, Playwright 390 px | bestanden | Claude |
| 2026-12-20 | Freigabe neu: Admin öffnet ganze Wochen, Trainer buchen dort jedes freie Kästchen (Nutzerentscheidung, ersetzt Zeitfenster) | pgTAP 95, Vitest 105, Playwright Admin öffnet/schließt, Trainer bucht 390 px | bestanden | Claude |
| 2026-12-20 | Umschalter Ansehen/Buchen entfernt: Admin bucht direkt in der Ansicht (Nutzerwunsch); KI-Zusammenfassung auf später verschoben | tsc, oxlint, Playwright Admin bucht direkt | bestanden | Claude |
| 2026-12-19 | AP-3.1 | pgTAP 007 (20), gesamt 84 | bestanden | Claude |
| 2026-12-19 | AP-3.2 | Vitest grid 14 | bestanden | Claude |
| 2026-12-19 | AP-3.3 | Vitest DayGrid 2; Playwright 1280 px Admin, 390 px Trainer | bestanden | Claude |
| 2026-12-19 | AP-3.4 | Playwright: Spiel U13 NR Süd + NR Nord, Teilen mit U11, 3. Mannschaft abgelehnt, Freigabe, Woche kopieren 2× (keine Duplikate) | bestanden | Claude |
| 2026-12-19 | AP-3.5 | Playwright 390 px trainer1 | bestanden | Claude |
| 2026-12-19 | AP-3.6 | Playwright Termin U11 heute/+4 | bestanden | Claude |
| | AP-3.7 | | | |
| | Phase 3 Integration + Regression | | | |
| 2026-12-19 | AP-3.rev | Review-Bericht | bestanden | Claude |
| 2026-12-19 | AP-3.doc | Sichtprüfung | bestanden | Claude |
| 2026-12-20 | AP-3b.1 | pgTAP 115 (009: 20 neu), Vitest 105, tsc, oxlint | bestanden | Claude |
| 2026-12-20 | AP-3b.2 | Vitest 123 (18 neu), tsc, oxlint | bestanden | Claude |
| 2026-12-20 | AP-3b.3 | Vitest 128, tsc, oxlint, Playwright plan.cjs (Plätze/Prio, 4 Spiele, 7 Trainings übernommen, 2. Planung 'schon gebucht', 390px), regress.cjs | bestanden | Claude |
| 2026-12-20 | AP-3b.4 | Vitest 132 (4 neu), tsc, oxlint, Playwright bus.cjs/busev.cjs (Admin 2 Busse, Konflikt-Anzeige, Umbenennen; Trainer nur lesen 390px; Termin + Kalender) | bestanden | Claude |
| 2026-12-20 | AP-3b.rev | pgTAP 118, Vitest 134, tsc, oxlint, Playwright plan/bus/chk/regress | bestanden | Claude |
| 2026-12-20 | AP-3b.doc | Sichtprüfung | bestanden | Claude |
| 2026-12-20 | Änderungen: Vereinstermine (club_events, Kalender, Demnächst), Spielberichte-Knopf, „Termine“ mit eigenen Mannschaften zuerst, Import im einfachen Excel-Aufbau | pgTAP 125, Vitest 137, tsc, oxlint, Playwright aend.cjs, regress.cjs | bestanden | Claude |
| 2026-12-20 | Änderungen: Kalender-Knopf entfernt, „Spielberichte aller Mannschaften“, Terminarten Mannschaftstag/Sonstiges, Busbuchung beim Termin (auch Trainer) | pgTAP 130, Vitest 138, tsc, oxlint, Playwright tbus/tbus2, regress.cjs | bestanden | Claude |
| 2026-12-20 | Termine und Kalender zusammengelegt (Liste/Monat), Felder → Feldeinteilung | Vitest 138, tsc, oxlint, Playwright merge.cjs, regress.cjs | bestanden | Claude |
| 2026-12-20 | Admin: bis zu drei Mannschaften gleichzeitig je Platz (DB-Grenze 3, Raster in drei Spuren, Spiel-Dialog „voll“ ab 3) | pgTAP 131, Vitest 139, tsc, oxlint, Playwright (regress 13 OK, drei Spuren sichtbar, vierte Buchung abgewiesen) | bestanden | Claude |
| 2026-12-20 | Reiter „Kalender“ (statt Termine, Filter für Trainer nur Meine/Alle, Admins auch einzeln) und neuer Reiter „Anwesenheitslisten“ (alle Mannschaften, eigene bearbeiten) | Vitest 139, tsc, oxlint, Playwright (regress 14 OK, Kalender-/Listen-Check Trainer und Admin, Handy-Leiste) | bestanden | Claude |
| 2026-12-20 | „+ Termin“ im Kalender; Termin mit Platz und Platzbuchung mit Termin verknüpft; Reiter „Präsenzen“ und „Felder“ | Vitest 139, tsc, oxlint, pgTAP 131, Playwright (regress 14 OK; Termin mit Platz, Buchung legt Termin an, belegter Platz → Hinweis, Admin-Mannschaftswahl) | bestanden | Claude |
| 2026-12-20 | Buchung löschen löscht verknüpften Termin; Kopfzeile „AFC St. Martin Moos“ | Vitest 139, tsc, oxlint, Playwright (Buchung → Termin angelegt → beide gelöscht; Kopfzeile Handy) | bestanden | Claude |
| 2026-12-20 | Termin löschen löscht Platzbuchung (FK cascade); keine Mannschaftsbuchung ohne Termin | pgTAP 134, Vitest 139, tsc, oxlint, Playwright (regress 14 OK, Buchung ↔ Termin löschen) | bestanden | Claude |
| 2026-12-20 | Trainingsphilosophie als PDF im Reiter Training; Kalender standardmäßig Monat; Spielberichte aus „Mehr“ entfernt | pgTAP 138, Vitest 139, tsc, oxlint, Playwright (Admin lädt PDF hoch, Trainer öffnet es, kein Upload für Trainer, Monat Standard, regress OK) | bestanden | Claude |
| 2026-12-21 | Trainingseinheiten in vier Kategorien (Admin-Upload PDF/Bild/GIF/Video); Zu-/Absagen zu Vereinsterminen; Titel „Feldeinteilung“ | pgTAP 148, Vitest 139, tsc, oxlint, Playwright (Upload GIF und PDF, Trainer sieht ohne Admin-Knöpfe, Löschen; Zusage setzen/zurücknehmen, Namen sichtbar; regress OK) | bestanden | Claude |
| 2026-12-21 | Zu-/Absage auf der Startseite, Änderungsverlauf für Admins; „Trainingsübungen“; Ajax-Turnier mit berechneter Verteilung, Ergebnissen und Punkten | pgTAP 151, Vitest 145, tsc, oxlint, Playwright (Startseite Zu-/Absage, Admin sieht Änderung, Ajax 12er und 15er mit Pause, Punkte, Neuladen behält Stand; regress OK) | bestanden | Claude |
| 2026-12-21 | Trainingsübung mit fester Struktur (Titel, Prinzipien/Schwerpunkte, Spieler, Material, Ablauf, Coaching), Bearbeiten | pgTAP 152, Vitest 145, tsc, oxlint, Playwright (Admin legt an und bearbeitet, Trainer sieht alle Abschnitte) | bestanden | Claude |
| 2026-12-21 | „Trainingsprinzipien“ statt Trainingsphilosophie; PDF direkt in der App angezeigt (pdf.js), auch bei Übungen | Vitest 145, tsc, oxlint, Build, Playwright (2-seitiges PDF am Handy und PC als 2 Seiten sichtbar, alte Adresse leitet um) | bestanden | Claude |
| 2026-12-21 | Fehler behoben: „Woche planen“ und „Woche kopieren“ legen Termine an; alte Buchungen ohne Termin nachverknüpft | pgTAP 155, Vitest 145, tsc, oxlint, Playwright (7 Trainings geplant → 7 Termine, Woche kopiert → 7 neue Termine; regress OK) | bestanden | Claude |
| 2026-12-21 | Ajax-Turnier: Spielernamen aus dem Mannschaftskader (Kurznamen) | Vitest 147, tsc, oxlint, Playwright (Kader U11 übernommen, Nummern und Kurznamen in den Runden) | bestanden | Claude |
| 2026-12-21 | Ajax-Turnier: Nummern zufällig oder je Spieler direkt vergeben | Vitest 147, tsc, oxlint, Playwright (Nr. 3 direkt gesetzt, Zufall mischt, Runden zeigen neue Nummern) | bestanden | Claude |
| 2026-12-21 | Ajax-Turnier: in den Runden nur Nummern | tsc, oxlint, Vitest, Playwright (Runde zeigt nur Nummern) | bestanden | Claude |
| 2026-12-21 | Ajax-Reset, Kader nur eigene Mannschaften, Präsenzen „Weitere Mannschaften“, Reiter „Feldplan“, Wichtige Dokumente | tsc, oxlint, Vitest 147, pgTAP 160, Playwright 10 + Regression 14 | bestanden | Claude |
| 2026-12-21 | Benutzerverwaltung: Benutzername/Passwort statt Einladung (Edge Function manage-user), Profile ändern/löschen, Trainerdaten (Kontakt, Lizenzen, Historie) | tsc, oxlint, Vitest 150, pgTAP 169, Playwright Benutzer 9 + Batch 10 + Regression 14 | bestanden | Claude |
| 2026-12-21 | Fix: Benutzer löschen scheiterte an Triggern (Zu-/Absage-Protokoll, created_by bei Terminen/Notizen) | pgTAP 174 (neu 020_user_delete, vorher rot) | bestanden | Claude |
| 2026-12-21 | Benutzer & Trainer übersichtlicher: Liste mit Funktion, Details per Klick, Knopf „+ Neues Profil“; Mannschafts-Häkchen beim Laden korrekt | tsc, oxlint, Vitest 150, Playwright Benutzer 10 + Regression 14 | bestanden | Claude |
| 2026-12-21 | Kalender öffnet wieder in der Listenansicht (Monat über `?ansicht=monat`) | tsc, oxlint, Vitest, Playwright Regression | bestanden | Claude |
| 2026-12-21 | App-Name am Smartphone „Trainerapp“ (Manifest short_name, apple-mobile-web-app-title) | Build, Manifest geprüft | bestanden | Claude |
| 2026-12-21 | Abmelden führt zur Startseite; nächste Anmeldung (z. B. neuer Trainer) landet auf „Start“ statt „Mehr“ | tsc, oxlint, Vitest, Playwright Abmelden + Regression 14 | bestanden | Claude |
| 2026-12-21 | Fix: Vereinstermin mit Zu-/Absagen ließ sich nicht löschen (Protokoll-Trigger) | pgTAP 177 (neu 021_club_event_delete) | bestanden | Claude |
| 2026-12-21 | Busbuchung bei Vereinsterminen; Stammverein bei Spielern (Pflicht, Bestand „St. Martin Moos“, Import Spalte E); Knopf „Heute“ in Kalender/Feldplan entfernt; Busübersicht über Kalender statt Mehr | tsc, oxlint, Vitest 150, pgTAP 185, Playwright Stammverein/Bus 6 + Kalender 6 + Regression 14 | bestanden | Claude |
| 2026-12-21 | Busübersicht als Monatsansicht (reservierte Tage, Fahrten je Tag), ohne „Diese Woche“ | tsc, oxlint, Vitest 150, Playwright Busübersicht 4 + Regression 14 | bestanden | Claude |
| 2026-12-21 | Feedback an den Verein (Mehr; optional anonym; Admin-Eingang mit „Erledigt“) | pgTAP 192 (neu 024_feedback), tsc, oxlint, Vitest 150, Playwright Feedback 6 | bestanden | Claude |
| 2026-12-21 | Feldplan: „Sonstiges“ mit Bezeichnung (Musikkapelle, Camps, Externe …), ohne Mannschaft, eigene Farbe | tsc, oxlint, Vitest 150, Playwright Sonstiges 2 + Regression 14 | bestanden | Claude |
| 2026-12-21 | Gesamte Jugendliste (Suche, Filter Mannschaft/Stammverein) | tsc, oxlint, Vitest 150, Playwright Jugendliste 6 | bestanden | Claude |
| 2026-12-21 | Platz auf Start und im Kalender (gebuchtes Feld, sonst Ort), St. Leonhard als Ort ohne Feldplan | tsc, oxlint, Vitest 155, Playwright platz (8) + alle 6 Felder, regress 14/14 | bestanden | Claude |
| 2026-12-21 | Wochenplanung: Sonstiges eintragen (mehrere Plätze × Tage); Admin löscht Feedback | tsc, oxlint, Vitest 155, pgTAP 194, Playwright wsonst (5) + fbdel (5), regress 14/14 | bestanden | Claude |
| 2026-12-21 | Wochen-Ausdruck der Feldeinteilung (A4), Mannschaftsfarben nach Vorlage, Trainer ändern Farbe | tsc, oxlint, Vitest 159, pgTAP 202, Playwright druck (9, PDF 1 Seite) + farbe (3), regress 14/14 | bestanden | Claude |
| 2026-12-21 | Umfassender Test (Termine, Spiele, Spieler, Bus, Feld, Doppelbuchungen); Fix: verschobener Termin nimmt Platz und Bus mit | pgTAP 241 (neu 026: 39), Vitest 159, Playwright e2e 13+15+6, regress 14/14 | bestanden | Claude |
| 2026-12-22 | Feldwünsche: Wunsch in nicht freigegebener Woche (Feldplan, Termin), Admin-Feldanfragen mit Bestätigen/Zähler, Trainer buchen belegte Felder mit Hinweis | tsc, oxlint, Vitest 159, pgTAP 255 (neu 027: 14), Playwright feldwuensche 19/19, termine-bus-platz 14, spieler-serie 15, feldplan-admin 6, regress 14/14 | bestanden | Claude |
| 2026-12-22 | Kaderübersicht: Stammverein immer neben dem Jahrgang, Knöpfe brechen am Handy um | tsc, oxlint, Vitest 159, Playwright Kader-Check, regress 14/14 | bestanden | Claude |
| 2026-12-22 | Kaderübersicht: nur „Bearbeiten“, „Inaktiv“ und „Löschen“ im Bearbeiten-Formular | tsc, oxlint, Vitest 159, Playwright spieler-serie 16/16, regress 14/14 | bestanden | Claude |
| 2026-12-22 | Jugendliste: sortierbar nach Name, Mannschaft, Geburtsdatum, Stammverein (Spaltenkopf antippen) | tsc, oxlint, Vitest 159, Playwright Sortier-Check | bestanden | Claude |
| 2026-12-22 | Start: Termine bearbeitbar; Mitteilungen an Trainer bei bestätigtem/abgelehntem Feldwunsch | tsc, oxlint, Vitest 159, pgTAP 265 (neu 028: 10), Playwright feldwuensche 23, start-bearbeiten 5, termine-bus-platz 14, spieler-serie 16, feldplan-admin 6, regress 14/14 | bestanden | Claude |
| 2026-12-22 | Test Buchen/Verknüpfung Feld ↔ Termin; Fix: Ändern im Feldplan verschiebt Termin (+ zweite Hälfte, Bus), Verschieben in geschlossene Woche → Wunsch | pgTAP 285 (neu 029: 20), Vitest 159, Playwright buchen-verknuepft 15, feldwuensche 23, termine-bus-platz 14, spieler-serie 16, feldplan-admin 6, start-bearbeiten 5, regress 14/14 | bestanden | Claude |
| 2026-12-22 | Termin bearbeiten: Platz (auch Wünsche) änderbar | pgTAP 296 (neu 030: 11), Vitest 159, Playwright platz-bearbeiten 9, buchen-verknuepft 15, feldwuensche 23, termine-bus-platz 14, spieler-serie 16, feldplan-admin 6, start-bearbeiten 5, regress 14/14 | bestanden | Claude |
| 2026-12-22 | Mehrere Busse je Spiel, Feldplan immer Woche, Veo-Kamera reservieren | pgTAP 305 (neu 031: 9), Vitest 159, Playwright busse-veo-woche 7, termine-bus-platz 18, buchen-verknuepft 15, feldwuensche 23, spieler-serie 16, feldplan-admin 6, start-bearbeiten 5, platz-bearbeiten 9, regress 14/14 | bestanden | Claude |
| 2026-12-22 | Wochenplanung: Plätze teilen; Feldplan ab 9:00, 16:00 beim Öffnen links | Vitest 160, Playwright planung-teilen 9, feldplan-zeiten 10, regress 14, feldplan-admin 6, feldwuensche 23, buchen-verknuepft 15, termine-bus-platz 18, busse-veo-woche 7, platz-bearbeiten 9, start-bearbeiten 5 | bestanden | Claude |
| 2026-12-22 | Termin bearbeiten: Bus und Veo-Kamera nachträglich änderbar | Vitest 160, Playwright bus-veo-bearbeiten 9, start-bearbeiten 5, platz-bearbeiten 9, termine-bus-platz 18, busse-veo-woche 7, regress 14 | bestanden | Claude |
| 2026-12-22 | Symbole 🚌/🎥 auf Start, in Präsenzen und Kalender | Vitest 160, Playwright bus-veo-bearbeiten 12, start-bearbeiten 5, regress 14 | bestanden | Claude |
| 2026-12-23 | Fix: Kamera in „Termin bearbeiten“ als Häkchen im Formular | Vitest 160, Playwright bus-veo-bearbeiten 15, start-bearbeiten 5, platz-bearbeiten 9, termine-bus-platz 18, busse-veo-woche 7, regress 14 | bestanden | Claude |
| 2026-12-23 | Präsenzliste nach Anwesenheit sortiert, Kennzahl Ø TOP 8 | Vitest 161, Playwright praesenz-sortierung 7, regress 14 | bestanden | Claude |
| 2026-12-27 | Feldplan-Wochenwechsel oben, keine automatischen Kabinen, Keep-alive | Vitest 161, Playwright wochenwechsel-kabinen 8, planung-teilen 9, feldplan-zeiten 10, feldplan-admin 6, buchen-verknuepft 15, regress 14 | bestanden | Claude |
| 2026-12-27 | Feldplan: Knopf „Heute“ | Playwright feldplan-heute 4, wochenwechsel-kabinen 8, feldplan-zeiten 10 | bestanden | Claude |
| 2026-12-29 | Trainer buchen Spiele, auf Wunsch auf ganzem Feld (offene Woche fest, sonst Wunsch) | pgTAP 359 (neu 033: 19), Vitest 169, Playwright ganzes-feld 19, buchen-verknuepft, platz-bearbeiten, termine-bus-platz, feldplan-admin, planung-teilen | bestanden | Claude |
| | AP-4.1 | | | |
| | AP-4.2 | | | |
| | AP-4.3 | | | |
| | AP-4.4 | | | |
| | AP-4.5 | | | |
| | AP-4.6 | | | |
| | Phase 4 Integration + Regression | | | |
| | AP-4.rev | | | |
| | AP-4.doc | | | |
| | AP-5.1 | | | |
| | AP-5.2 | | | |
| | AP-5.3 | | | |
| | AP-5.4 | | | |
| | Phase 5 Integration + Regression | | | |
| | AP-5.rev | | | |
| | AP-5.doc | | | |

## 10. Dokumentation

- **Projektdokumentation:** `DOKUMENTATION.md` (Repo-Root) – umfassende
  Beschreibung von Architektur, Datenmodell, Komponenten, Konventionen und
  Erweiterungspunkten. Wird in AP-1.doc angelegt und je Phase im
  AP-<N>.doc aktualisiert.
- **Datei-Map:** `reference_file_map.md` (Repo-Root) – tabellarische
  Übersicht aller projektrelevanten Dateien (Datei | Zweck | Wichtige
  Funktionen/Inhalte | Hängt ab von). Wird in AP-1.1 angelegt und von
  jedem AP gepflegt, das Dateien anlegt oder wesentlich ändert.
