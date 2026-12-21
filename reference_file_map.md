# Datei-Map: Vereinsapp

_Stand: 2026-12-19 (Phase 2)_

| Datei                                                      | Zweck                                                           | Wichtige Funktionen/Inhalte                           | Hängt ab von                                |
| ---------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------- |
| `PLAN.md`                                                  | Projektplan mit Arbeitspaketen und Status                       | Abschnitte 0–10, Statustabelle                        | –                                           |
| `README.md`                                                | Einstieg, Befehle                                               | npm-Skripte                                           | –                                           |
| `reference_file_map.md`                                    | Diese Datei-Übersicht                                           | –                                                     | –                                           |
| `package.json` / `package-lock.json`                       | Abhängigkeiten und npm-Skripte                                  | `dev`, `build`, `lint`, `typecheck`, `test`           | –                                           |
| `vite.config.ts`                                           | Vite-Konfiguration                                              | Plugins React, Tailwind                               | `@vitejs/plugin-react`, `@tailwindcss/vite` |
| `vitest.config.ts`                                         | Testkonfiguration                                               | jsdom, Setup-Datei, Testmuster `src/**`, `scripts/**` | `src/test/setup.ts`                         |
| `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` | TypeScript-Projekte (strict) für App bzw. Konfigurationsdateien | –                                                     | –                                           |
| `.oxlintrc.json`                                           | Linter-Regeln (oxlint, React-Hooks-Regeln)                      | –                                                     | –                                           |
| `.prettierrc`, `.prettierignore`, `.editorconfig`          | Formatierung                                                    | –                                                     | –                                           |
| `.gitignore`                                               | Ausschlüsse, u. a. `data/`, `*.xlsx`, `.env*`                   | –                                                     | –                                           |
| `.nvmrc`                                                   | Node-Version 22                                                 | –                                                     | –                                           |
| `index.html`                                               | HTML-Einstieg, `lang="de"`                                      | lädt `src/main.tsx`                                   | –                                           |
| `public/favicon.svg`                                       | Favicon (Platzhalter)                                           | –                                                     | –                                           |
| `src/main.tsx`                                             | React-Einstieg                                                  | rendert `<App />`                                     | `src/App.tsx`, `src/index.css`              |
| `src/App.tsx`                                              | Wurzelkomponente (vorläufig)                                    | `App`                                                 | –                                           |
| `src/index.css`                                            | Tailwind-Import, Farbvariablen                                  | `--color-primary`                                     | Tailwind                                    |
| `src/test/setup.ts`                                        | Test-Setup                                                      | jest-dom-Matcher                                      | –                                           |
| `src/App.test.tsx`                                         | Test der Wurzelkomponente                                       | –                                                     | `src/App.tsx`                               |
| `node_modules/`, `dist/`                                   | Generiert, nicht anfassen                                       | –                                                     | –                                           |
| `.env.example` | Vorlage für `.env.local` (Supabase-URL, öffentlicher Key) | – | – |
| `src/lib/env.ts` | Liest und prüft die Supabase-Umgebungsvariablen | `readSupabaseEnv(env)` | – |
| `src/lib/env.test.ts` | Tests zu `readSupabaseEnv` | – | `src/lib/env.ts` |
| `src/lib/supabase.ts` | Einziger Supabase-Client der App | `supabase` | `env.ts`, `database.types.ts` |
| `src/lib/database.types.ts` | Generierte DB-Typen (`npm run db:types`), nicht von Hand ändern | `Database` | Migrationen |
| `supabase/config.jsonc` | Lokale Supabase-Konfiguration (Signup aus, Redirects) | – | – |
| `supabase/migrations/20261219160000_base_schema.sql` | Basis-Schema: seasons, teams, profiles, team_trainers, players, RLS | `is_admin()`, `is_trainer_of(team_id)`, `handle_new_user()`, `protect_profile_role()` | `auth.users` |
| `supabase/tests/001_base_rls.test.sql` | pgTAP-Tests der Basis-Rechte | 21 Tests | Basis-Migration |
| `supabase/seed.sql` | Erfundene Testdaten und Test-Logins für lokal | Saison 2026/27, U11, U13, Erste M.; Termine relativ zu heute, Anwesenheit, Co-Trainer/Betreuer | Basis-Migration |
| `supabase/README.md`, `supabase/.gitignore` | Von der CLI erzeugt | – | – |
| `src/features/auth/AuthContext.ts` | Auth-Context und Typen | `AuthContext`, `AuthState`, `Profile` | `database.types.ts` |
| `src/features/auth/AuthProvider.tsx` | Sitzung und Profil laden | `AuthProvider` | `lib/supabase.ts` |
| `src/features/auth/useAuth.ts` | Zugriff auf den Auth-Context | `useAuth()` | `AuthContext.ts` |
| `src/features/auth/RequireAuth.tsx` | Routenschutz (optional nur Admin) | `RequireAuth({ adminOnly })` | `useAuth.ts` |
| `src/features/auth/LoginPage.tsx` | Anmeldung `/login` | `LoginPage` | `lib/supabase.ts` |
| `src/features/auth/ForgotPasswordPage.tsx` | `/passwort-vergessen` | `ForgotPasswordPage` | `lib/supabase.ts` |
| `src/features/auth/SetPasswordPage.tsx` | `/passwort-setzen` (Einladung/Zurücksetzen) | `SetPasswordPage` | `lib/supabase.ts`, `passwordRules.ts` |
| `src/features/auth/AuthCard.tsx` | Layout der Auth-Seiten | `AuthCard`, `inputClass`, `primaryButtonClass` | – |
| `src/features/auth/passwordRules.ts` | Passwortregeln, sichere Weiterleitung | `validateNewPassword()`, `safeRedirectTarget()` | – |
| `src/features/auth/*.test.ts(x)` | Tests für RequireAuth und Passwortregeln | – | – |
| `src/test/renderWithAuth.tsx` | Test-Helfer mit Fake-Auth und Memory-Router | `fakeAuth()`, `renderRoutes()` | `AuthContext.ts` |
| `src/components/layout/AppLayout.tsx` | Rahmen aller angemeldeten Seiten | `AppLayout` | `BottomNav`, `SideNav` |
| `src/components/layout/BottomNav.tsx` | Navigation unten (< 768 px) | `BottomNav` | `navItems.tsx` |
| `src/components/layout/SideNav.tsx` | Navigation links (≥ 768 px) | `SideNav` | `navItems.tsx` |
| `src/components/layout/navItems.tsx` | Die sechs Hauptbereiche mit Icons (inkl. Kalender) | `navItems` | – |
| `src/components/ui/Button.tsx`, `Card.tsx`, `PageHeader.tsx`, `EmptyState.tsx`, `Spinner.tsx`, `Page.tsx` | Basis-UI-Bausteine (Tailwind) | gleichnamige Komponenten | – |
| `src/pages/ComingSoonPage.tsx` | Platzhalter für noch nicht gebaute Bereiche | `ComingSoonPage({ title })` | UI-Bausteine |
| `src/pages/MorePage.tsx` | `/mehr`: Profil, Verwaltung (Admin), Abmelden | `MorePage` | `useAuth.ts` |
| `src/**/BottomNav.test.tsx`, `MorePage.test.tsx` | Tests Navigation und Mehr-Seite | – | – |
| `public/icons/*.png` | App-Icons aus dem Vereinswappen (192, 512, maskable, Apple 180) | – | – |
| `supabase/functions/invite-trainer/index.ts` | Edge Function: Trainer einladen (nur Admin), ohne externe Abhängigkeiten | `Deno.serve` POST | Auth-/REST-API, `validate.ts` |
| `supabase/functions/invite-trainer/validate.ts` | Eingabeprüfung der Einladung | `validateInvite(body)` | – |
| `supabase/functions/invite-trainer/validate.test.ts` | Tests der Eingabeprüfung (Vitest) | – | `validate.ts` |
| `supabase/functions/deno.json` | Deno-Einstellungen der Functions | – | – |
| `src/components/ui/form.tsx` | Formular-Bausteine | `inputClass`, `Field`, `ErrorText` | – |
| `src/features/admin/api.ts` | Daten-Hooks der Verwaltung | `useSeasons`, `useTeamsOfSeason`, `useTrainers`, `useInviteTrainer`, `useSetTrainerTeams`, `useSetRole` u. a. | `lib/supabase.ts` |
| `src/features/admin/AdminPage.tsx` | `/admin` Übersicht (inkl. Excel-Import) | `AdminPage`, `BackToAdmin` | – |
| `src/features/admin/SeasonsAdmin.tsx` | `/admin/saisonen` | `SeasonsAdmin` | `api.ts` |
| `src/features/admin/TeamsAdmin.tsx` | `/admin/mannschaften` (Name, Reihenfolge, Farbe, Feldbedarf bei Spielen) | `TeamsAdmin` | `api.ts` |
| `src/features/admin/TrainersAdmin.tsx` | `/admin/trainer`: einladen, zuordnen, Rollen | `TrainersAdmin` | `api.ts`, `useAuth` |
| `src/features/teams/api.ts` | Daten-Hooks für Saison, Mannschaften, Spieler, Spielernotizen | `useTeams`, `useMyTeamIds`, `useCanEditTeam`, `usePlayers`, `useSavePlayer`, `useSeason` u. a. | `lib/supabase.ts`, `canEditTeam.ts` |
| `src/features/teams/canEditTeam.ts` | Bearbeitungsrecht in der Oberfläche | `canEditTeam(teamId, myTeamIds, isAdmin)` | – |
| `src/features/teams/sortPlayers.ts` | Sortierung, Kapitänsregel, Kader aufteilen | `sortPlayers()`, `captainConflict()`, `groupSquad()` | – |
| `src/features/teams/HomePage.tsx` | Startseite: Karte „Heute“, meine Mannschaften mit Links Termine/Auswertung | `HomePage` | `api.ts`, `attendance/TodayCard` |
| `src/features/teams/TeamsPage.tsx` | `/mannschaften` (alle, eigene zuerst) | `TeamsPage` | `api.ts` |
| `src/features/teams/TeamDetailPage.tsx` | `/mannschaften/:teamId` Kaderliste (Spieler, darunter Co-Trainer & Betreuer), bearbeiten | `TeamDetailPage` | `api.ts`, `PlayerForm.tsx`, `groupSquad` |
| `src/features/teams/PlayerForm.tsx` | Formular Person anlegen/bearbeiten (Rolle, Kapitän nur bei Spielern) | `PlayerForm` | `sortPlayers.ts` |
| `src/features/teams/*.test.ts(x)` | Tests canEditTeam, Sortierung, Detailseite | – | – |
| `DOKUMENTATION.md` | Projektdokumentation (Architektur, Datenmodell, Betrieb, Erweiterung) | Abschnitte 1–8 | – |
| `.env.production` | Öffentliche Werte des Produktivprojekts für den Build | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (Publishable Key) | – |
| `.env.development.example` | Öffentliche Werte des Dev-Projekts (Vorlage für `.env.local`) | – | – |
| `.github/workflows/ci.yml` | Prüfungen bei jedem Push (Secret-Scan, lint, typecheck, test, build, pgTAP) | Jobs `check`, `database` | – |
| `.github/workflows/deploy.yml` | Produktion: Prüfungen → Supabase → Cloudflare Pages | Jobs `checks`, `backend`, `frontend` | `ci.yml`, `scripts/ci/set-auth-config.sh` |
| `.github/workflows/db-dev.yml` | Dev-Projekt aktualisieren (Push auf `phase-*`) | – | `scripts/ci/set-auth-config.sh` |
| `.github/workflows/backup.yml` | Wöchentliche verschlüsselte Datensicherung | – | – |
| `scripts/ci/set-auth-config.sh` | Auth-Einstellungen per Management-API setzen | `set-auth-config.sh <ref> <site-url> <redirects>` | `SUPABASE_ACCESS_TOKEN` |
| `supabase/migrations/20261219170000_set_current_season.sql` | Aktuelle Saison atomar umschalten | `set_current_season(p_season_id)` | Basis-Migration |
| `supabase/tests/005_set_current_season.test.sql` | pgTAP-Tests dazu | 4 Tests | – |
| `supabase/migrations/20261219200000_events_attendance.sql` | Termine, Anwesenheit, Kaderrolle (`players.squad_role`), Spielernotizen, Statistik-View, RLS | `events`, `attendance`, `player_notes`, `player_attendance_stats`, `team_of_player(uuid)` | Basis-Migration |
| `supabase/tests/002_attendance_rls.test.sql` | pgTAP-Tests Termine/Anwesenheit/Statistik | 22 Tests | – |
| `supabase/tests/003_player_notes_rls.test.sql` | pgTAP-Tests Spielernotizen (nur eigene Mannschaft) | 11 Tests | – |
| `supabase/migrations/20261219210000_events_protect.sql` | Termin-Metadaten schützen, kein Mannschaftswechsel | `protect_event_update()` | Termine-Migration |
| `supabase/tests/004_events_protect.test.sql` | pgTAP-Tests dazu | 3 Tests | – |
| `supabase/migrations/20261219220000_explicit_grants.sql` | Explizite Tabellenrechte für authenticated/service_role (+ Default-Privileges) | – | alle Tabellen |
| `supabase/migrations/20261219230000_fields.sql` | Phase 3: Anlagen, Plätze, Buchungen (15 min, Puffer), Freigaben, Prüf-Trigger, RLS | `venues`, `fields`, `field_bookings`, `field_windows`, `check_field_booking`, `booking_from`, `teams.color`, `teams.field_need` | `is_admin`, `is_trainer_of` |
| `supabase/migrations/20261220000000_fields_data.sql` | Stammdaten: Anlagen Mortin/Moos und die 6 Plätze (feste IDs, auch in Produktion) | – | `fields.sql` |
| `supabase/migrations/20261220010000_game_reports.sql` | Ergebnis/Bericht in `events`, Trigger `set_report_meta`, Tabelle `game_report_summaries` | – | `events` |
| `supabase/migrations/20261220020000_fields_full_names.sql` | Plätze mit vollem Namen im Raster | – | `fields` |
| `supabase/migrations/20261220030000_open_weeks.sql` | Freigabe ganzer Wochen (`field_open_weeks`) statt Zeitfenstern; `check_field_booking` neu; `field_windows` entfernt | `field_open_weeks` | `fields.sql` |
| `supabase/migrations/20261220040000_planning.sql` | Phase 3b: Belag/Priorität der Plätze, nicht bespielbare Plätze, feste Trainingszeiten, Gästekabine, Busse und Busfahrten; `check_field_booking` neu | `field_unavailable`, `team_training_slots`, `buses`, `bus_trips`, `check_bus_trip`, `set_field_surface`, `fields.surface`, `fields.priority`, `field_bookings.cabin_guest` | `fields.sql`, `open_weeks.sql` |
| `supabase/migrations/20261220050000_club_events.sql` | Vereinstermine für alle, nur Admin schreibt | `club_events`, `club_event_kind` | `is_admin` |
| `supabase/migrations/20261220060000_event_types_bus.sql` | Terminarten `mannschaftstag`, `sonstiges`; Trainer der Mannschaft dürfen Busfahrten buchen | Policy `bus_trips_write` | `planning.sql` |
| `supabase/migrations/20261220070000_three_teams.sql` | Admins dürfen einen Platz mit bis zu drei Mannschaften gleichzeitig belegen | Funktion `check_field_booking` (Grenze 3) | `planning.sql` |
| `supabase/migrations/20261220080000_booking_follows_event.sql` | Termin gelöscht → Platzbuchungen gelöscht | FK `field_bookings_event_id_fkey` on delete cascade | `fields.sql` |
| `supabase/migrations/20261220090000_documents.sql` | Storage-Bucket `dokumente` mit Policies (lesen alle, schreiben Admin) | Bucket, Policies `dokumente_*` | Basis-Migration (`is_admin`) |
| `supabase/tests/013_documents.test.sql` | pgTAP: Bucket privat, Trainer liest, Admin lädt hoch | 4 Tests | – |
| `supabase/migrations/20261221010000_training_units.sql` | Trainingseinheiten nach Kategorien; Bucket erlaubt Bilder/Videos (50 MB) | `training_units` | `documents.sql` |
| `supabase/migrations/20261221020000_club_event_responses.sql` | Zu-/Absagen zu Vereinsterminen | `club_event_responses` | `club_events.sql` |
| `supabase/tests/014_training_units.test.sql` | pgTAP Trainingseinheiten | 5 Tests | – |
| `supabase/tests/015_club_event_responses.test.sql` | pgTAP Zu-/Absagen | 5 Tests | – |
| `src/features/training/categories.ts` | Kategorien, erlaubte Dateitypen | `TRAINING_CATEGORIES`, `categoryBySlug`, `fileKind` | – |
| `src/features/training/api.ts` | Einheiten laden (signierte Links), anlegen mit Upload, löschen | `useUnits`, `useUnitCounts`, `useSaveUnit`, `useDeleteUnit` | `lib/supabase` |
| `src/features/training/CategoryPage.tsx` | Einheiten einer Kategorie, Admin-Dialog | `CategoryPage` | `api.ts` |
| `src/features/club/ClubRsvp.tsx` | Zusage/Absage-Knöpfe mit Namensliste | `ClubRsvp` | `club/api` |
| `supabase/migrations/20261221030000_club_response_log.sql` | Verlauf der Zu-/Absagen (Trigger), nur Admins lesen | `club_event_response_log`, `log_club_response()` | `club_event_responses.sql` |
| `supabase/tests/016_club_response_log.test.sql` | pgTAP Verlauf | 3 Tests | – |
| `supabase/migrations/20261221040000_training_unit_structure.sql` | Struktur einer Trainingsübung (Prinzipien, Spieler, Material, Ablauf, Coaching) | Spalten in `training_units` | `training_units.sql` |
| `supabase/migrations/20261221050000_link_unlinked_bookings.sql` | Buchungen ohne Termin nachträglich mit Termin verknüpfen | `link_unlinked_bookings()` | `booking_follows_event.sql` |
| `supabase/tests/017_link_unlinked_bookings.test.sql` | pgTAP Nachverknüpfung | 3 Tests | – |
| `src/features/ajax/schedule.ts` | Ajax-Turnier: Verteilung berechnen, Kennzahlen, Punkte, Rangliste | `generateSchedule`, `scheduleStats`, `playerPoints`, `ranking`, `PRESETS`, `configError` | – |
| `src/features/ajax/storage.ts` | Turnierstand im Browser sichern | `loadAjax`, `saveAjax` | – |
| `src/features/ajax/AjaxPage.tsx` | Seite Ajax-Turnier | `AjaxPage` | `schedule.ts`, `RoundTimer` |
| `src/features/ajax/RoundTimer.tsx` | Rundenuhr | `RoundTimer` | – |
| `src/features/ajax/RosterPicker.tsx` | Spieler aus einem Kader fürs Turnier auswählen | `RosterPicker` | `teams/api`, `names.ts` |
| `src/features/ajax/names.ts` | Kurznamen „Max M.“ | `shortName`, `shortNames` | – |
| `src/features/documents/api.ts` | Dokument laden (signierter Link), hochladen, löschen | `useDocument`, `useUploadDocument`, `useDeleteDocument`, `PHILOSOPHY_FILE` | `lib/supabase` |
| `src/components/pdf/PdfViewer.tsx` | PDF direkt in der Seite anzeigen (pdf.js, alle Seiten als Canvas) | `PdfViewer` | `pdfjs-dist` |
| `src/features/documents/PhilosophyPage.tsx` | Trainingsprinzipien als PDF ansehen (direkt angezeigt), Admin verwaltet | `PhilosophyPage` | `api.ts` |
| `src/features/documents/TrainingPage.tsx` | Reiter Training: Knopf Trainingsphilosophie und Kategorien | `TrainingPage` | – |
| `supabase/tests/012_booking_follows_event.test.sql` | pgTAP: Buchung verschwindet mit dem Termin | 3 Tests | – |
| `supabase/tests/006_grants.test.sql` | pgTAP-Tests der Tabellenrechte | 3 Tests | – |
| `supabase/tests/007_fields_rls.test.sql` | pgTAP: Rechte und Belegungsregeln der Feldeinteilung (20) | – | – |
| `supabase/tests/008_game_reports.test.sql` | pgTAP: Spielergebnis/-bericht und Zusammenfassungen (7) | – | – |
| `supabase/tests/009_planning.test.sql` | pgTAP: Planung – Belag/Priorität, gesperrte Plätze, Trainingszeiten, Gästekabine, Busse (23) | – | – |
| `supabase/tests/010_club_events.test.sql` | pgTAP: Vereinstermine (7) | – | – |
| `supabase/tests/011_event_types_bus.test.sql` | pgTAP: neue Terminarten, Busbuchung durch Trainer (5) | – | – |
| `.github/workflows/first-admin.yml` | Manuell: Person einladen und zum Admin machen (erster Admin) | Eingaben `email`, `full_name` | Secret `SUPABASE_ACCESS_TOKEN` |
| `src/config/club.ts` | Vereinsname, Kurzname, App-Titel, Logo-Pfad | `club` | – |

## Phase 2 – Anwesenheit (Frontend)

| Datei | Zweck | Wichtige Exporte | Abhängig von |
|---|---|---|---|
| `src/lib/zonedTime.ts` | Datum/Uhrzeit in Europe/Rome ohne Zusatzbibliothek | `toUtcIso`, `toZoned`, `todayZoned`, `addDays`, `weekdayOf`, `formatDate`, `formatMonth` | – |
| `src/lib/zonedTime.test.ts` | Tests inkl. Zeitumstellung | – | – |
| `src/components/ui/Modal.tsx` | Overlay-Fenster (Escape/Hintergrund schließt) | `Modal` | – |
| `src/features/attendance/eventLabels.ts` | Terminarten: Namen, Kürzel (T, MS, FS, TN, HAT), Farben, Wochentage | `EVENT_TYPES`, `eventLabel`, `eventShort`, `eventColor`, `isGame`, `WEEKDAYS` | DB-Typen |
| `src/features/attendance/api.ts` | Daten-Hooks Termine und Anwesenheit | `useEvents`, `useEvent`, `useCreateEvents`, `useUpdateEvent`, `useDeleteEvent`, `useAttendance`, `useSetAttendance`, `useTodayEvents`, `useAttendanceMatrix` | `seriesEdit.ts`, `matrixStats.ts` |
| `src/features/attendance/recurrence.ts` (+ Test) | Trainingsserie erzeugen | `generateSeries`, `SeriesInput`, `MAX_SERIES_EVENTS` | `zonedTime` |
| `src/features/attendance/seriesEdit.ts` (+ Test) | Neue Uhrzeit für Serientermine | `applyTimeChange` | `zonedTime` |
| `src/features/attendance/toggleStatus.ts` (+ Test) | Status umschalten, Zähler, „Alle anwesend“ | `toggleStatus`, `countPresent`, `missingPlayers`, `Marks` | – |
| `src/features/attendance/matrixStats.ts` (+ Test) | Auswertung und Filter Alle/Training/Spiele | `filterEvents`, `computeStats`, `markKey`, `MatrixData` | `eventLabels` |
| `src/features/attendance/EventForm.tsx` | Einzeltermin anlegen/bearbeiten (Umfang bei Serien) | `EventForm` | `api`, `zonedTime` |
| `src/features/attendance/SeriesForm.tsx` | Trainingsserie mit Start-/Enddatum und Vorschau | `SeriesForm` | `recurrence` |
| `src/features/attendance/EventEditDialog.tsx` | Bearbeiten/Löschen (nur diesen / alle folgenden) | `EventEditDialog` | `api`, `EventForm` |
| `src/features/attendance/EventBadge.tsx` | Farbiges Kürzel der Terminart | `EventBadge` | `eventLabels` |
| `src/features/attendance/EventListPage.tsx` | `/anwesenheit/:teamId` – Termine der Saison | `EventListPage` | obige |
| `src/features/attendance/AttendancePage.tsx` (+ Test) | `/anwesenheit/termin/:eventId` – Anwesenheit erfassen | `AttendancePage` | `AttendanceRow`, `toggleStatus` |
| `src/features/attendance/AttendanceRow.tsx` | Zeile mit ✓/E/U-Knöpfen | `AttendanceRow` | – |
| `src/features/attendance/TodayCard.tsx` | Startseite: heutige Termine | `TodayCard` | `api` |
| `src/features/attendance/NewEventDialog.tsx` | „Neuer Termin“ mit Mannschaftswahl, Bus und Platz (Buchung mit `event_id`) | `NewEventDialog` | `EventForm`, `fields/api`, `buses/api` |
| `src/features/fields/FieldPicker.tsx` | Platzauswahl beim Anlegen eines Termins, zeigt Belegung | `FieldPicker` | `fields/api`, `grid` |
| `src/features/attendance/AttendanceListsPage.tsx` | Reiter „Präsenzen“: alle Mannschaften (eigene zuerst), Links Präsenzliste und Termine | `AttendanceListsPage` | `teams/api`, `auth/useAuth` |
| `src/features/attendance/TeamStatsPage.tsx` | `/anwesenheit/:teamId/auswertung` – Tabelle und Matrix | `TeamStatsPage` | `matrixStats`, `AttendanceMatrix` |
| `src/features/attendance/AttendanceMatrix.tsx` | Matrix Spieler × Termine | `AttendanceMatrix` | `matrixStats` |
| `src/features/attendance/exportXlsx.ts` (+ Test) | Excel-Export im Layout der Vereinslisten | `buildAttendanceRows`, `exportFileName`, `downloadAttendanceXlsx` | `write-excel-file` (dynamisch geladen) |
| `src/features/reports/api.ts` | Daten-Hooks Spielberichte | `useSaveReport`, `useWeekGames`, `useWeekSummary`, `WeekGame` | Supabase |
| `src/features/reports/GameReportCard.tsx` (+ Test) | Ergebnis und Bericht im Spiel-Termin | `GameReportCard`, `REPORT_MAX` | `api` |
| `src/features/reports/ReportsPage.tsx` | `/spielberichte` – Spiele einer Woche mit Ergebnis und Bericht | `ReportsPage` | `api`, `WeekSummary` |
| `src/features/reports/WeekSummary.tsx` | Wochenüberblick (S/U/N, Berichte) und KI-Zusammenfassung | `WeekSummary` | `api` |
| `src/features/fields/grid.ts` (+ Test) | Raster-Logik Feldeinteilung (15 min, Puffer, Spuren, Trainer-Buchbarkeit, Feldbedarf, Termin-Zuordnung) | `toMin`, `fromMin`, `occupied`, `gridRange`, `layoutField`, `trainerMaxEnd`, `defaultFieldNeed`, `fieldNeedWarning`, `bookingsForEvent`, Typen `Booking`, `Window`, `FieldInfo` | `zonedTime`, DB-Typen |
| `src/features/fields/api.ts` | Daten-Hooks Feldeinteilung | `useVenues`, `useBookings`, `useOpenWeeks`, `useSetWeekOpen`, `useSaveBookings`, `useUpdateBooking`, `useDeleteBooking`, `bookingError`, `BookingRow` | Supabase, `grid` |
| `src/features/fields/teamColors.ts` | Mannschaftsfarben: Fallback, lesbare Schriftfarbe, Vorschläge aus dem Excel | `DEFAULT_TEAM_COLOR`, `textOn`, `SUGGESTED_COLORS` | – |
| `src/features/fields/DayGrid.tsx` (+ Test) | Raster eines Tages (Plätze × 15-Min-Kästchen, Kabine/Gästekabine, geteilt, Freigaben, nicht bespielbar) | `DayGrid`, `GridVenue` | `grid`, `teamColors` |
| `src/features/fields/FieldsPage.tsx` | `/felder` – Tag/Woche, direkt buchen, Woche für Trainer öffnen/schließen, Details, Löschen | `FieldsPage` | `DayGrid`, Dialoge, `api` |
| `src/features/fields/BookingDialog.tsx` | Buchung anlegen/bearbeiten (Admin alle Arten, Trainer nur Training in Freigabe) | `BookingDialog` | `api`, `grid` |
| `src/features/fields/CopyWeekDialog.tsx` | Admin: Buchungen einer Woche wöchentlich bis Datum kopieren, belegte überspringen | `CopyWeekDialog` | Supabase, `grid` |
| `src/features/fields/EventFieldInfo.tsx` | Bereich „Feld“ in der Termin-Ansicht | `EventFieldInfo` | `api`, `grid` |
| `src/features/planning/distribute.ts` (+ Test) | Verteil- und Kabinenlogik der Wochenplanung (rein) | `planWeek`, `assignGameCabins`, `cabinsOf`, `NO_FIELD_FREE`, `FIELD_BLOCKED`, Typen `PlanField`, `PlanSlot`, `PlanBooking`, `Proposal` | `fields/grid`, `zonedTime` |
| `src/features/planning/games.ts` (+ Test) | Platzauswahl für Heimspiele, Spieldauer, Erste Mannschaft, Tagesformat, `?woche=`-Prüfung | `gameFieldOptions`, `defaultGameMinutes`, `WARMUP_MINUTES`, `isFirstTeam`, `fmtDay`, `dayParam` | `zonedTime` |
| `src/features/planning/api.ts` | Daten-Hooks Wochenplanung | `useUnavailable`, `useSetUnavailable`, `useSetPriorities`, `useTrainingSlots`, `useAddTrainingSlots`, `useDeleteTrainingSlot`, `useWeekGames`, `useSaveGame`, `GAME_TYPES` | Supabase |
| `src/features/planning/PlanningPage.tsx` (+ Test) | `/planung` – Woche wählen, Schritte Plätze/Spiele/Trainings | `PlanningPage` | Tabs |
| `src/features/planning/AvailabilityTab.tsx` | Bespielbarkeit Platz × Tag, Warnliste, Reihenfolge der Plätze | `AvailabilityTab` | `api`, `fields/api` |
| `src/features/planning/GamesTab.tsx` | Spiele der Woche mit Platz/Kabinen, Link zur Busplanung | `GamesTab` | `GameDialog`, `api` |
| `src/features/planning/GameDialog.tsx` | Spiel eintragen bzw. Platz und Kabinen zuweisen | `GameDialog` | `distribute`, `games`, `api` |
| `src/features/planning/TrainingsTab.tsx` | Feste Trainingszeiten, „Woche planen“, Vorschlag übernehmen | `TrainingsTab` | `distribute`, `api`, `fields/api` |
| `src/features/buses/api.ts` | Daten-Hooks Busse | `useBuses`, `useUpdateBus`, `useBusTrips`, `useEventBusTrips`, `useAwayGames`, `useSaveTrip`, `useDeleteTrip` | Supabase |
| `src/features/buses/trips.ts` (+ Test) | Vorschlag Abfahrt/Rückkehr, Bus belegt? | `defaultTripTimes`, `busBusy`, `busChoiceError`, `BusChoice` | – |
| `src/features/buses/BusesPage.tsx` | `/busse` – Auswärtsspiele, Busse zuordnen, Wochenübersicht, Busse verwalten | `BusesPage` | `TripDialog`, `api` |
| `src/features/buses/TripDialog.tsx` | Bus zuordnen / Fahrt bearbeiten | `TripDialog` | `api`, `trips` |
| `src/features/buses/EventBusInfo.tsx` | Bereich „Bus“ in der Termin-Ansicht, buchen/ändern/entfernen für Trainer der Mannschaft und Admins | `EventBusInfo` | `api`, `TripDialog` |
| `src/features/buses/BusFields.tsx` | Abschnitt „Bus buchen“ im Formular für neue Termine | `BusFields` | `api`, `trips` |
| `src/features/club/api.ts` | Daten-Hooks Vereinstermine | `useClubEvents`, `useSaveClubEvent`, `useDeleteClubEvent`, `clubKindLabel`, `ClubEvent` | Supabase |
| `src/features/club/ClubEventDialog.tsx` | Vereinstermin anlegen/bearbeiten/löschen (Admin) | `ClubEventDialog` | `api` |
| `src/features/teams/UpcomingCard.tsx` | Startseite „Demnächst“ | `UpcomingCard`, `TEAM_DAYS`, `CLUB_DAYS` | `attendance/api`, `club/api` |
| `src/features/import/parseAttendanceSheet.ts` (+ Test) | Excel-Anwesenheitsliste lesen (Spieler, Termine, 1/E/U, Warnungen) | `parseAttendanceSheet`, `toIsoDate`, `ParsedSheet` | `attendance/eventLabels` |
| `src/features/import/planImport.ts` (+ Test) | Neue vs. vorhandene Spieler bestimmen | `planImport`, `nameKey` | – |
| `src/features/import/matchEvents.ts` (+ Test) | Excel-Spalten vorhandenen Terminen am selben Tag zuordnen | `matchEvents` | `zonedTime` |
| `src/features/calendar/monthGrid.ts` (+ Test) | Monatsraster Mo–So, Monat blättern, Titel | `monthGrid`, `shiftMonth`, `monthTitle` | `zonedTime` |
| `src/features/calendar/api.ts` | Termine mehrerer Mannschaften im Zeitraum | `useCalendarEvents` | Supabase |
| `src/features/calendar/CalendarPage.tsx` | Reiter „Kalender“: Liste/Monat, Filter (einzelne Mannschaften nur Admin), Vereinstermine, Bearbeiten | `CalendarPage` | `monthGrid`, `api`, `teams/api`, `attendance/EventEditDialog` |
| `src/features/import/rosterImport.ts` (+ Test) | Vereinsliste lesen und Mannschaften/Spieler zuordnen | `parseRosterSheet`, `planRoster`, `teamKey`, `RosterRow` | `parseAttendanceSheet` (`toIsoDate`), `planImport` (`nameKey`) |
| `src/features/import/rosterApi.ts` | Daten-Hooks Vereinsliste | `useRosterContext`, `useImportRoster`, `RosterResult` | `rosterImport` |
| `src/features/import/RosterImportPage.tsx` | `/admin/vereinsliste` – Saison, Datei, Vorschau, übernehmen | `RosterImportPage` | `read-excel-file` (dynamisch), `rosterApi` |
| `src/features/import/api.ts` | Import (Spieler, Termine ergänzen, Anwesenheit ohne Überschreiben) | `useImportSquad`, `IMPORT_START_TIME` | `planImport`, `zonedTime` |
| `src/features/import/ImportPage.tsx` | `/admin/import` – Saison/Mannschaft, Datei, Vorschau, übernehmen | `ImportPage` | `read-excel-file` (dynamisch), `api` |
| `src/features/teams/PlayerPage.tsx` | `/mannschaften/:teamId/spieler/:playerId` – Stammdaten, Saisonwerte, Notizen | `PlayerPage` | `api`, `PlayerNotes` |
| `src/features/teams/PlayerNotes.tsx` (+ Test) | Notizen anlegen/bearbeiten/löschen (nur eigene Mannschaft) | `PlayerNotes` | `api` (`usePlayerNotes`, `useSaveNote`, `useDeleteNote`) |
| `src/router.tsx` | Alle Routen (öffentlich, angemeldet, `adminOnly`) inkl. Anwesenheit, Spielerseite, Import | `routes`, `createAppRouter()` | Seiten aller Features |
| `src/features/attendance/teamKpis.ts` (+ Test) | Kennzahlen der Mannschaft (Einheiten, Quoten, Fehlzeiten, Trend) | `teamKpis` | `matrixStats` |
| `src/features/attendance/TeamKpiCards.tsx` | Kennzahlen-Karten in der Auswertung | `TeamKpiCards` | `teamKpis` |
