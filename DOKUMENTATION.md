# Vereinsapp – Dokumentation

_Stand: 2026-12-19 · Bezieht sich auf: PLAN.md (Version 1), Phasen 1 und 2 abgeschlossen_

## 1. Überblick

Die Vereinsapp ist eine Progressive Web App (PWA) für die Trainer des Fußballvereins. Sie läuft im
Browser am PC und lässt sich am Smartphone auf den Homescreen installieren. Version 1 umfasst
Anmeldung nur per Einladung, Mannschaften und Kaderlisten (Spieler, Co-Trainer, Betreuer) mit
Spielernotizen, Termine und Trainingsserien, Anwesenheit mit Auswertung und Excel-Export,
Spielerlisten-Import für Admins und die Verwaltung (Trainer, Saisonen, Mannschaften). Es folgen
Feldeinteilung, Trainingsprinzipien und Trainingsinhalte.

- Produktion: https://afc-stmartin-moos.pages.dev (alte Adresse https://vereinsapp-1sq.pages.dev läuft übergangsweise weiter) (Supabase-Projekt `vereinsapp`, Ref `rjulkgxjxjzzqnbpucyi`)
- Entwicklung: Supabase-Projekt `vereinsapp-dev` (Ref `wbivpvhudmsiiphwutjy`) bzw. lokal per Supabase CLI
- Einstieg im Code: `src/main.tsx` → `src/App.tsx` → `src/router.tsx`

## 2. Architektur

```
Browser (React-App, PWA)
   │  supabase-js mit öffentlichem Publishable Key + Token des angemeldeten Nutzers
   ▼
Supabase (Frankfurt)
   ├─ Auth            Anmeldung (Benutzername oder E-Mail), Passwort ändern
   ├─ PostgREST       Tabellen-Zugriff; jede Zeile geschützt durch Row Level Security
   │     └─ Postgres  Tabellen, RLS-Policies, Hilfsfunktionen is_admin(), is_trainer_of()
   └─ Edge Functions  manage-user (braucht den Service-Key, prüft Admin selbst)

GitHub Actions ──► Supabase (Migrationen, Functions, Auth-Einstellungen)
               └─► Cloudflare Pages (statische App aus dist/)
```

Es gibt keinen eigenen Server. Alle Rechte setzt die Datenbank durch; die Oberfläche blendet
Knöpfe nur zusätzlich aus.

## 3. Datenmodell

| Tabelle               | Zweck                                                                           | Wichtige Spalten                                                                                                                                                                                                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seasons`             | Saisonen, genau eine ist aktuell                                                | `name`, `starts_on`, `ends_on`, `is_current` (Unique-Index: nur eine `true`)                                                                                                                                                                                                                                                                                         |
| `teams`               | Mannschaften einer Saison                                                       | `season_id`, `name`, `sort_order`, `color` (Hex, Farbe im Raster), `field_need` (`halb`/`ganz`: Feldbedarf bei Spielen)                                                                                                                                                                                                                                              |
| `profiles`            | Ein Profil je Auth-Nutzer (per Trigger angelegt)                                | `id` = `auth.users.id`, `full_name`, `role` (`trainer` / `co_trainer` / `betreuer` / `admin`; nur `admin` hat Sonderrechte)                                                                                                                                                                                                                                          |
| `team_trainers`       | Zuordnung Trainer ↔ Mannschaft (n:m)                                            | `team_id`, `profile_id`                                                                                                                                                                                                                                                                                                                                              |
| `players`             | Kader einer Mannschaft                                                          | `first_name`, `last_name`, `birth_date`, `captain_role` (`C`/`VC`, je Mannschaft max. eins, nur bei Spielern), `is_active`, `squad_role` (`spieler` / `co_trainer` / `betreuer`), `home_club` (Stammverein, Pflicht; Standard „St. Martin Moos“)                                                                                                                     |
| `events`              | Termine einer Mannschaft                                                        | `type` (`training`, `meisterschaft`, `freundschaftsspiel`, `turnier`, `hallentraining`, `mannschaftstag`, `sonstiges`), `starts_at`, `ends_at`, `location`, `opponent`, `is_home`, `note`, `series_id` (gleich für alle Termine einer Trainingsserie), `created_by`                                                                                                  |
| `attendance`          | Anwesenheit je Termin und Person                                                | Schlüssel `(event_id, player_id)`, `status` (`anwesend` / `entschuldigt` / `unentschuldigt`), `updated_by`, `updated_at`                                                                                                                                                                                                                                             |
| `venues`              | Anlagen (Mortin, Moos)                                                          | `name`, `sort_order`                                                                                                                                                                                                                                                                                                                                                 |
| `fields`              | Buchbare Plätze                                                                 | `venue_id`, `name`, `short_name`, `full_field_key` (gleicher Schlüssel = zwei Hälften eines ganzen Feldes; `null` = ganzes Feld), `surface` (`naturrasen`/`kunstrasen`, aus dem Namen vorbelegt), `priority` (kleiner = zuerst)                                                                                                                                      |
| `field_unavailable`   | Platz an einem Tag nicht bespielbar                                             | Schlüssel `(field_id, date)`, `note`                                                                                                                                                                                                                                                                                                                                 |
| `team_training_slots` | Feste Trainingszeiten je Mannschaft und Saison                                  | `season_id`, `team_id`, `venue_id` (Ort), `weekday` (1 = Mo … 7 = So), `start_time`, `end_time`, `cabin_auto`                                                                                                                                                                                                                                                        |
| `buses`               | Vereinsbusse                                                                    | `name` (eindeutig), `seats`, `sort_order` (3 Platzhalter „Bus 1–3“ per Migration)                                                                                                                                                                                                                                                                                    |
| `bus_trips`           | Busfahrt zu einem Termin oder Vereinstermin                                     | `bus_id`, `event_id` oder `club_event_id` (genau eines; mehrere Busse je Termin, je Bus einmal), `depart_at`, `return_at`, `note`                                                                                                                                                                                                                                    |
| `field_bookings`      | Feldeinteilung tagesgenau im 15-Minuten-Raster                                  | `field_id`, `date`, `start_time`, `end_time` (Vielfache von 15 min), `team_id`, `kind` (`training`/`spiel`/`sperre`/`sonstiges`), `cabin`, `cabin_guest` (Gästekabine bei Heimspielen), `with_buffer` (graues Kästchen 15 min davor, belegt mit), `note`, `event_id`, `is_request` (Feldwunsch eines Trainers, belegt nichts, bis der Admin bestätigt), `created_by` |
| `notifications`       | Mitteilungen in der App (z. B. Feldwunsch bestätigt/abgelehnt)                  | `profile_id` (Empfänger), `kind`, `title`, `body`, `link`, `read_at`; nur eigene lesen/als gelesen markieren, angelegt nur per Trigger                                                                                                                                                                                                                               |
| `camera_reservations` | Veo-Kamera (eine im Verein) je Spiel reserviert                                 | `event_id` (PK), `note`, `created_by`; nur Spiele, keine zeitliche Überschneidung (Trigger `check_camera_reservation`, beim Verschieben `check_camera_on_event_move`), schreiben Trainer der Mannschaft/Admin                                                                                                                                                        |
| `field_open_weeks`    | Vom Admin zur Buchung durch Trainer geöffnete Wochen                            | `week_start` (Montag), `opened_by`, `opened_at`                                                                                                                                                                                                                                                                                                                      |
| `club_events`         | Vereinstermine ohne Mannschaft (Sitzung, Fortbildung, Veranstaltung, Sonstiges) | `title`, `kind`, `starts_at`, `ends_at`, `location`, `note`, `important` (auf der Startseite unter „Demnächst“)                                                                                                                                                                                                                                                      |
| `activity_log`        | Logbuch: wer hat wann was getan                                                 | `at`, `user_id`, `user_name` (bleibt nach Kontolöschung), `area`, `action`, `summary`, `details` (JSON: `label`, `old`, `new`); nur Admins lesen, niemand schreibt über die API                                                                                                                                                                                      |
| `player_notes`        | Notizen zu einer Person                                                         | `player_id`, `body` (1–2000 Zeichen), `created_by`, `created_at`, `updated_at`                                                                                                                                                                                                                                                                                       |

**View `player_attendance_stats`** (`security_invoker`): je Person und Saison `events_total`
(Termine der Mannschaft bis jetzt innerhalb der Saisondaten, Datum in Europe/Rome), `present`,
`excused`, `unexcused`, `present_pct` (eine Nachkommastelle). Die Auswertungsseite rechnet
dieselben Werte im Browser (`matrixStats.ts`), weil sie zusätzlich nach Terminart filtert.

**Rechte (RLS):** Angemeldete lesen alle Tabellen. Schreiben: `seasons`, `teams`,
`team_trainers` nur Admins; `players` nur Trainer der Mannschaft (`is_trainer_of(team_id)`) oder
Admins; `venues`, `fields`, `field_open_weeks`, `field_unavailable`, `team_training_slots`, `buses`, `club_events` nur Admins; `bus_trips` Admins und Trainer der Mannschaft des Termins; `field_bookings` anlegen Admin oder Trainer der Mannschaft, ändern nur Admin, löschen Admin bzw. Trainer nur Trainings und Wünsche der eigenen Mannschaft; Wünsche bestätigt nur der Admin (`is_request` → false); `profiles` eigener Name bzw. Admin; Rollen ändern nur Admins (Trigger
`protect_profile_role`). `events` und `attendance`: lesen alle Angemeldeten, schreiben Trainer der
Mannschaft bzw. Admins. `player_notes` abweichend: lesen und anlegen nur Trainer der Mannschaft und
Admins, ändern/löschen nur der Verfasser oder ein Admin. Nicht angemeldete (`anon`) sehen nichts.

**Trigger:** `created_by`/`updated_by` kommen immer aus der Sitzung; Anwesenheit nur für Personen
der Mannschaft des Termins (`check_attendance_team`); Termine behalten `created_by` und können die
Mannschaft nicht wechseln (`protect_event_update`); Notizen behalten Verfasser und Datum.
`check_field_booking` (security definer, mit Advisory-Lock je Platz und Tag): Trainer buchen nur
Trainings, nur in einer geöffneten Woche und nur freie Kästchen (Puffer erzwungen, keine Notiz);
Admins dürfen teilen, aber höchstens 3 Buchungen gleichzeitig (Migration `20261220070000_three_teams.sql`); Sperren vertragen keine andere
Belegung; nicht bespielbare Plätze (`field_unavailable`) sind für alle gesperrt (bei Änderungen nur, wenn Platz oder Tag wechseln); Trainer setzen keine Gästekabine; ein verknüpfter Termin muss zur Mannschaft gehören. `check_bus_trip`: ein Bus kann nicht gleichzeitig zwei Fahrten machen. Ohne Benutzer-JWT (Seed) bzw. als
`service_role` gelten Admin-Regeln.

**Funktionen:** `is_admin()`, `is_trainer_of(team_id)` (security definer), `set_current_season(id)`
(security invoker, nur Admin, schaltet atomar um), `handle_new_user()` (Trigger auf `auth.users`),
`team_of_player(player_id)` (security definer, für die Notiz-Policies).

## 4. Komponenten im Detail

- **Auth** (`src/features/auth/`): `AuthProvider` hält Sitzung und Profil, leert beim Abmelden den
  Daten-Cache. `useAuth()` liefert `{ state, isAdmin, signOut, reloadProfile }`. `RequireAuth`
  schützt Routen (optional `adminOnly`). Seiten: `/login`, `/passwort-vergessen`, `/passwort-setzen`
  (Ziel von Einladungs- und Zurücksetzen-Links).
- **Layout** (`src/components/layout/`): `AppLayout` mit `BottomNav` (Handy) bzw. `SideNav` (PC);
  die Bereiche stehen in `navItems.tsx`.
- **UI-Bausteine** (`src/components/ui/`): `Button`, `Card`, `Page`, `PageHeader`, `EmptyState`,
  `Spinner`, `Modal`, `form.tsx` (`Field`, `inputClass`, `ErrorText`).
- **Mannschaften** (`src/features/teams/`): Startseite mit eigenen Mannschaften, `/mannschaften`,
  `/mannschaften/:teamId` mit Spielerliste. Hooks in `api.ts` (`useTeams`, `useMyTeamIds`,
  `useCanEditTeam`, `usePlayers`, `useSavePlayer` …).
- **Kader und Spielerseite** (`src/features/teams/`): Kaderliste mit eigenem Bereich
  „Co-Trainer & Betreuer“ (`groupSquad`), Formular mit Rolle; Personen lassen sich inaktiv setzen oder endgültig löschen (mit Rückfrage,
  Anwesenheit und Notizen werden mitgelöscht); `/mannschaften/:teamId/spieler/:playerId`
  zeigt Stammdaten, Saisonwerte und – nur für Trainer der Mannschaft – die Notizen (`PlayerNotes`).
- **Anwesenheit** (`src/features/attendance/`): `/anwesenheit` (alle Mannschaften, eigene zuerst),
  `/anwesenheit/:teamId` (Termine anstehend/vergangen; anlegen einzeln oder als Serie mit Start- und
  Enddatum; ✎ bearbeiten/löschen, bei Serien „nur diesen“ oder „diesen und alle folgenden“),
  `/anwesenheit/termin/:eventId` (✓/E/U je Person, „Alle anwesend“, Blättern zum vorherigen/nächsten
  Termin der Mannschaft, optimistisch gespeichert,
  Mutationen nacheinander), `/anwesenheit/:teamId/auswertung` (Kennzahlen der Mannschaft aus
  `teamKpis.ts`; durchgeführte Einheiten stehen immer da, die übrigen Kennzahlen
  per Knopf „Kennzahlen anzeigen“: Ø Anwesenheit, Ø Spieler je Termin, letzte 4 Wochen,
  Fehlzeiten, bester/schwächster Termin, Spieler unter 50 %; Tabelle und Matrix, Filter
  Alle/Training/Spiele, Excel-Export mit Zeile „Gesamt Einheiten“). Startseite: Karte „Heute“. Zeitrechnung ohne Zusatzbibliothek
  in `src/lib/zonedTime.ts` (Europe/Rome, Zeitumstellung getestet). Serien erzeugt
  `generateSeries` (max. 300 Termine), Uhrzeitänderungen `applyTimeChange`.
- **Uhrzeiten eingeben** (`src/components/ui/TimeInput.tsx`): in allen Formularen gleich. Am PC das
  normale Uhrzeit-Feld, auf Touch-Geräten zwei Auswahllisten (Stunde, Minute),
  weil die eingebaute Android-Uhr ihre Knöpfe zum Bestätigen auf manchen Handys nicht zeigt.
  Termine, Serien und Vereinstermine erlauben nur Viertelstunden wie der Feldplan (`SLOT_MINUTES`),
  Busse am Handy 5-Minuten-Schritte. Alte Zeiten dazwischen bleiben, bis man sie ändert.
- **„Alle anwesend“** in `AttendancePage`: sind alle markiert, wird der Knopf zu „Alle abwesend“
  und setzt alle Einträge zurück (Rückfrage nur, wenn E/U dabei sind).
- **Kalender** (`src/features/calendar/`, `/kalender`, eigener Reiter): Monatsraster Mo–So
  (`monthGrid`), Filter meine / alle / eine Mannschaft, Punkte am Handy und Zeit+Mannschaft am PC,
  Tagesliste mit Link zur Anwesenheit und ✎-Knopf (nur bei eigenen Mannschaften bzw. Admin, `canEditTeam`),
  der den bekannten `EventEditDialog` zum Bearbeiten/Löschen öffnet. `useCalendarEvents` nutzt den Query-Schlüssel `events`, damit
  Änderungen an Terminen den Kalender automatisch auffrischen.
- **Excel-Export** (`exportXlsx.ts`): Layout der bisherigen Vereinslisten (Datumszeile, Kürzelzeile,
  1/E/U, Anwesend/Prozent/Unentschuldigt); `write-excel-file` wird erst beim Klick geladen.
- **Import** (`src/features/import/`, `/admin/import`): nur Admins (Route `adminOnly`). Excel wird
  mit `read-excel-file` nur im Browser gelesen, `parseAttendanceSheet` erkennt das Vereinsformat,
  Vorschau mit editierbaren Namen; `planImport` verhindert doppelte Spieler. Saison und Mannschaft
  sind wählbar, also auch frühere Saisonen. Optional wird die Anwesenheit übernommen: `matchEvents`
  ordnet jede Excel-Spalte einem vorhandenen Termin am selben Tag (Rom-Zeit, gleiche Art bevorzugt)
  zu; nur fehlende Termine werden neu angelegt (17:00, Notiz „aus Excel übernommen“). Anwesenheit wird
  mit `ignoreDuplicates` geschrieben, vorhandene Einträge bleiben unverändert; ein erneuter Import
  ist damit harmlos. Bei einem Fehler werden die neu angelegten Termine wieder entfernt. Die Datenbank erlaubt die gleichen Schreibzugriffe auch Trainern
  für ihre eigene Mannschaft – der Import gibt also niemandem zusätzliche Rechte.
- **Vereinsliste** (`/admin/vereinsliste`, `RosterImportPage`): Excel mit A Nachname, B Vorname,
  C Mannschaft, D Geburtsdatum, E Stammverein (leer = St. Martin Moos; ein angegebener
  Stammverein wird auch bei vorhandenen Spielern übernommen; Kopfzeile optional). `parseRosterSheet` liest, `planRoster` ordnet
  per `teamKey` (ohne Groß-/Kleinschreibung, Leerzeichen, Punkte) den Mannschaften der gewählten
  Saison zu und markiert neu / vorhanden (gleicher Name in derselben Mannschaft) / doppelt / Mannschaft
  fehlt. `useImportRoster` legt neue Spieler an, ergänzt fehlende Geburtsdaten vorhandener Spieler
  und legt auf Wunsch fehlende Mannschaften an. Wechselt ein Spieler die Mannschaft, entsteht ein
  neuer Eintrag; der alte bleibt in der bisherigen Mannschaft.
- **Verwaltung** (`src/features/admin/`): `/admin`, `/admin/trainer` („Benutzer & Trainer“:
  Liste aller Profile mit Funktion (Rolle · Mannschaften), Klick klappt Details auf (Rolle,
  Mannschaften, Link „Profil & Zugang“); Knopf „+ Neues Profil“ öffnet das Anlegeformular), `/admin/mannschaften`, `/admin/saisonen`. Keine E-Mail-Einladungen mehr.
- **Anmeldung mit Benutzername** (`src/lib/username.ts`): Konten mit Benutzername haben intern die
  E-Mail `<benutzername>@benutzer.invalid` (reservierte, nie zustellbare Domain). Das Anmeldefeld
  nimmt Benutzername oder E-Mail (`loginEmail`); alte Konten mit echter E-Mail funktionieren weiter.
  `profiles.username` (eindeutig, a–z 0–9 . _ -, 3–30) ist nur über die Edge Function änderbar
  (Trigger `protect_profile_role`).
- **Logbuch** (`src/features/activity/`, `/admin/logbuch`, nur Admins): Aktivitäten aller Benutzer mit
  Filter Person, Bereich, Zeitraum und Suche. Befüllt durch Trigger `activity_insert/_update/_delete`
  (`log_activity`, je Anweisung ein Eintrag, Serien/Importe zusammengefasst) auf allen Tabellen,
  `log_attendance_activity` (Präsenz-Klicks am selben Termin innerhalb 30 Minuten = ein Eintrag),
  `log_sign_in` (Anmeldungen) und durch `manage-user` (Konten, RPC `write_activity`). Migration
  `20261229100000_activity_log.sql`. Nicht erfasst: Systemzugriffe ohne Person, Folgeänderungen
  anderer Trigger, Inhalte von Notizen/Trainerdaten/Feedback, anonymes Feedback, Seitenaufrufe, das
  Ändern des eigenen Passworts und das Hochladen des PDFs der Trainingsprinzipien. Fehler beim
  Protokollieren verhindern die Aktion nicht (nur Warnung im DB-Log). Einträge älter als 12 Monate
  werden beim nächsten Schreiben gelöscht. **Neue Tabelle:** Trigger ergänzen, Bezeichnung in
  `activity_label`, Feldnamen in `activity_diff`, ggf. Bereich in `activity.ts` (`areaLabel`).
- **Rollen** (`src/features/admin/roles.ts`): Trainer, Co-Trainer, Betreuer, Admin. Co-Trainer und
  Betreuer haben die gleichen Rechte wie Trainer (Rechte hängen an `is_admin()` und `team_trainers`).
- **Profile löschen**: in „Benutzer & Trainer“ beim aufgeklappten Profil oder unter „Profil & Zugang“,
  mit Rückfrage; das eigene Konto nicht.
- **Edge Function** `supabase/functions/manage-user/`: prüft den Aufrufer per Auth-API und
  `rpc/is_admin`, validiert (`validate.ts`), dann `create` (Admin-API `/auth/v1/admin/users` mit
  `email_confirm`, Rolle, Mannschaften), `update` (Benutzername und/oder Passwort) oder `delete`
  (nicht das eigene Konto; Profil, Trainerdaten, Zuordnungen und Zu-/Absagen fallen per Cascade
  weg, Präsenzen und Termine bleiben ohne Ersteller; die Trigger `protect_event_update`,
  `touch_player_note` und `log_club_response` lassen das zu, siehe Migration
  `20261221080000_user_delete_cascade.sql`). Ohne externe Abhängigkeiten; `verify_jwt` ist aus (`supabase/config.jsonc`),
  weil die Function selbst prüft.
- **Profil & Trainerdaten** (`src/features/profile/`): `/profil` (eigenes, aus „Mehr“) und
  `/admin/trainer/:profileId` (Admin). Name, Zugang (eigenes Passwort ändern; Admin: Benutzername,
  neues Passwort, löschen), Kontaktdaten (`trainer_details`), Lizenzen (`trainer_licenses`),
  Trainerhistorie (`trainer_history`). RLS: nur die Person selbst und Admins sehen und ändern diese
  Daten.

- **Jugendliste** (`src/features/teams/YouthListPage.tsx`, `/mannschaften/jugendliste`, Knopf
  „Gesamte Jugendliste“ in „Mannschaften“): alle Spieler der laufenden Saison in einer Tabelle (Name,
  Mannschaft, Geburtsdatum, Stammverein), Suche nach Name, Filter Mannschaft und Stammverein,
  „Nur Spieler“, „Inaktive zeigen“; Name verlinkt auf die Spielerseite. Lesen dürfen alle
  Angemeldeten (wie `players`). Künftige sensible Spielerdaten (Gesundheit, Kontakte) gehören in eine
  eigene Tabelle mit enger RLS, nicht in `players`.
- **Sonstige Belegungen im Feldplan:** Admin wählt Art „Sonstiges“, dann statt Mannschaft das Feld
  „Was wird eingetragen?“ (gespeichert in `note`, Vorschläge: Musikkapelle Marschprobe, Externe
  Mannschaft, Trainingslager, DELTA Fördertraining, JuniorCamp). Im Raster lila (`OTHER_COLOR`) mit
  dieser Bezeichnung; kein Termin wird angelegt. Mehrtägiges (z. B. Camp) je Tag eintragen bzw. mit
  „Woche kopieren“.
- **Wochenplanung – Plätze teilen**: `planWeek` nimmt zuerst freie Plätze; ist keiner frei, teilt
  er einen Platz mit anderen Trainings (`MAX_SHARE` = 3, nie mit Spiel/Sperre, Hinweis
  `FIELD_SHARED`). In der Platzwahl je Zeile sind belegte Plätze wählbar („geteilt mit …“), gesperrt
  nur nicht bespielbar, Sperre oder voll.
- **Kabinen in der Wochenplanung**: werden nicht mehr automatisch verteilt (Trainings-Vorschläge
  und `GameDialog` starten leer), nur von Hand. `assignGameCabins`/Kabinenlogik in `distribute.ts`
  bleibt ungenutzt bestehen.
- **Feldplan Wochenwechsel**: Vor/Zurück springt auf den Montag und scrollt nach oben. Knopf „Heute“
  springt in die aktuelle Woche und scrollt zum heutigen Tag (Überschrift mit Markierung „Heute“).
- **Live-Datenbank wach halten**: `.github/workflows/keepalive.yml` ruft täglich mit dem öffentlichen
  Schlüssel die REST-API ab (Gratis-Tarif pausiert nach 7 Tagen ohne Zugriff).
  Die Antwort 401 mit Code 42501 gilt dabei als Erfolg: Die Datenbank ist wach, nur ohne Anmeldung gesperrt.
- **Präsenzliste** (`TeamStatsPage`): standardmäßig nach Anwesenheit absteigend (Tabelle, Matrix,
  Excel in gleicher Reihenfolge), Name per Spaltenkopf wählbar; Kennzahl „Ø Anwesenheit TOP 8“
  (`teamKpis().topPct`, `TOP_N`); angezeigt werden nur Ø Anwesenheit, Ø TOP 8, Ø Spieler je Termin und „Unter 50 %“.
- **Symbole 🚌/🎥 in Listen** (`src/features/buses/EventIcons.tsx`): Start (Heute, Demnächst),
  Präsenzen-Terminliste und Kalender zeigen hinter dem Termin, ob ein Bus eingeplant bzw. die
  Veo-Kamera reserviert ist.
- **Termin bearbeiten – Bus und Kamera**: `EventEditDialog` zeigt bei Bus-Terminen `EventBusInfo`
  (Änderungen sofort gespeichert). Die Veo-Kamera ist ein Häkchen im `EventForm` (`currentVeo`,
  Hinweis `veoConflict`), folgt der gewählten Terminart und wird beim Speichern reserviert/freigegeben.
- **Veo-Kamera** (`src/features/camera/`, Migration `20261222130000_veo_camera.sql`): in der
  Termin-Ansicht von Spielen reservieren/freigeben (`EventCameraInfo`, zeigt belegendes Spiel über
  RPC `camera_conflict`), beim neuen Spiel per Häkchen, im Kalender „🎥 Veo“.
- **Mehrere Busse**: beim neuen Termin mehrere Busse per Häkchen (gleiche Abfahrt/Rückkehr,
  `BusChoice.busIds`); in der Termin-Ansicht „Weiteren Bus buchen“ übernimmt die Zeiten des ersten.
- **Feldeinteilung** (`src/features/fields/`, `/felder`, immer Wochenansicht Mo–So, `?datum=` wählt Woche und Tag; Raster täglich ab 9:00, beim Öffnen steht 16:00 links – `GRID_SCROLL_START`, der Bereich ab 16:00 füllt mindestens die sichtbare Breite): Raster wie im Excel-Gesamtplan
  (`DayGrid`): Zeilen = Plätze je Anlage, Spalten = 15-Minuten-Kästchen (Mo–Fr 15–21 Uhr, Sa/So ab
  9 Uhr, erweitert auf Buchungen/Freigaben), farbige Blöcke je Mannschaft mit grauem
  Kabinen-Kästchen davor, geteilte Plätze in zwei oder drei Spuren, für Trainer buchbare Kästchen hellgrün, Anlagen- und Platznamen bleiben beim
  seitlichen Scrollen sichtbar, Tag/Woche,
  `?datum=`. Admin bucht direkt durch Antippen eines leeren Kästchens (`BookingDialog`, Spiele mit Häkchen „Ganzes Feld“; „Platz teilen“ in den Details), Knopf „Woche für Trainer öffnen/schließen“
  (`field_open_weeks`) und „Woche kopieren“ (`CopyWeekDialog`, überspringt belegte Plätze). Trainer tippen in geöffneten Wochen auf
  freie (hellgrüne) Kästchen, buchen Trainings und Spiele und löschen eigene Trainings und selbst eingetragene Spiele.
  **Ganzes Feld** (Migration `20261229120000_whole_field_games.sql`): Bei Spielen auf einer Platzhälfte
  (`full_field_key`) bieten Feldplan und Termin (`WholeFieldOption`) das Häkchen „Ganzes Feld“ an,
  vorausgewählt bei `teams.field_need = 'ganz'`. Gebucht werden beide Hälften mit demselben Termin,
  in freigegebenen Wochen fest, sonst als Wunsch. Zusammengehörende Buchungen (`bookingGroup`: gleicher
  Termin, Zeit, Stand) sind eine Feldanfrage, werden gemeinsam bestätigt, abgelehnt oder vom Trainer
  gelöscht und ergeben eine Mitteilung; der Admin löscht feste Hälften einzeln. **Feldwünsche** (Migration
  `20261222090000_field_requests.sql`): In nicht freigegebenen Wochen trägt ein Trainer im Feldplan
  oder beim neuen Termin (`FieldPicker`, `NewEventDialog`, `fieldAsRequest`) einen Wunsch ein
  (`is_request`, auch für Spiele); Meldung „Die Feldbuchung für diesen Zeitraum ist noch nicht
  freigegeben“. Wünsche sind im Raster grau gestrichelt („Wunsch: U11“), dürfen sich überschneiden
  (Hinweis „bereits ein Wunsch hinterlegt“) und zählen nirgends als Belegung (Planung, Kopieren,
  Ausdruck: `confirmedOnly`). Der Admin sieht offene Wünsche als „Feldanfragen“ auf Start und im
  Feldplan (`FieldRequestsCard`, Überschneidungen markiert) und als roten Zähler am Menüpunkt
  „Feldplan“ (`FieldRequestsBadge`, alle 60 s aktualisiert; keine Push-/E-Mail-Benachrichtigung)
  und bestätigt mit einem Klick (dann prüft die Datenbank Sperre und max. 3 Belegungen) oder lehnt
  ab. Die Trainer der Mannschaft (und wer den Wunsch eingetragen hat) bekommen dann eine
  **Mitteilung** in der App (Tabelle `notifications`, Trigger `notify_field_request`, Migration
  `20261222100000_notifications.sql`; `NotificationsCard` auf Start mit „OK“ = gelesen,
  `NotificationsBadge` am Menüpunkt „Start“, alle 60 s aktualisiert). In freigegebenen Wochen dürfen Trainer auch belegte Felder buchen (max. 3, Sperren nie), mit
  Hinweis „schon von U13 (Trainer: …) belegt – bitte absprechen“ (`trainerNames`). Reine Logik in
  `grid.ts`. Termin-Ansicht zeigt den Platz (`EventFieldInfo`, Zuordnung über `event_id` oder
  gleiche Mannschaft und Zeit) oder „Noch kein Feld zugewiesen“. Wird ein Termin verschoben
  (Datum/Uhrzeit, auch „diesen und folgende“ einer Serie), ziehen verknüpfte Platzbuchungen und
  Busfahrten mit (Trigger `events_sync_moves` → `sync_event_moves()`, Migration
  `20261221140000_event_moves_bookings.sql`); passt der neue Zeitraum nicht, wird die Änderung mit
  „Termin nicht verschoben: …“ abgelehnt. Umgekehrt zieht eine im Feldplan geänderte Buchung
  (Tag/Zeit) den verknüpften Termin mit, und damit auch weitere Buchungen des Termins und den Bus
  (Trigger `field_bookings_sync_moves` → `sync_booking_moves()`, Migration
  `20261222110000_booking_event_link.sql`); bei Platzwechsel folgt ein automatisch eingetragener
  Ort. Verschiebt ein Trainer einen Termin in eine nicht freigegebene Woche, wird die feste
  Buchung zum Feldwunsch. In „Termin bearbeiten“ (`EventEditDialog`, `EventForm` mit
  `currentField`) ist der Platz änderbar: RPC `change_event_field(event, field|null, ganzes Feld)` (Migration
  `20261222120000_change_event_field.sql`) ersetzt die Buchungen des Termins durch eine auf dem neuen
  Platz zur Terminzeit (bzw. beiden Hälften; Trainer: Training und Spiel in freigegebener Woche fest, sonst Wunsch); „Ohne
  Feldplan“/„kein Platz“ entfernt die Buchung. Gilt auch bei Serien nur für diesen Termin. Löschen eines Termins löscht seine Buchungen (ohne
  „abgelehnt“-Mitteilung). Dieselbe Zuordnung nutzt
  `useEventPlace`/`eventPlace` (`fields/useEventPlace.ts`, `fields/eventPlace.ts`), um den Platz („Moos · Kunstrasen“,
  sonst den eingetragenen Ort) auf der Startseite („Heute“, „Demnächst“) und in der
  Kalender-Liste anzuzeigen. Plätze ohne Feldplan (`EXTRA_PLACES` in `src/config/club.ts`, z. B.
  St. Leonhard) sind im `FieldPicker` unter „Ohne Feldplan“ und als Vorschlag im Feld „Ort“
  wählbar; sie werden nur als `events.location` gespeichert und erscheinen nicht in der
  Feldeinteilung. Farbe und Feldbedarf je
  Mannschaft pflegt der Admin unter Verwaltung › Mannschaften. Farben: Migration
  `20261221130000_team_colors.sql` vergibt sie nach der Papiervorlage
  (`team_color_for_name`, z. B. U8 gelb, U11 hellblau, Erste dunkelblau), unbekannte Namen
  bekommen je Saison eine noch freie Ersatzfarbe (`pick_team_color`, Trigger
  `teams_default_color` bei jeder neuen Mannschaft, auch aus dem Import). Trainer ändern die
  Farbe ihrer Mannschaft auf der Kaderseite („Farbe im Feldplan ändern“, `TeamColorPicker`, RPC
  `set_team_color`: nur Trainer der Mannschaft oder Admin, nur die Farbe).
- **Wochen-Ausdruck** (`WeekPrintPage`, `/felder/druck?woche=`, Knopf „🖨 Woche drucken“ im
  Feldplan, für alle): eine A4-Seite hoch wie die Papiervorlage. Je Tag das Raster der Plätze
  (Werktag 15–21 Uhr, Wochenende 10–18:30 Uhr, erweitert um Buchungen; graues Kästchen mit
  Kabine), daneben „Spiele auf anderen Plätzen“ (Spiele ohne Feldbuchung, z. B. auswärts oder
  St. Leonhard), „Reservierung Bus“ und „Sonstiges“ (Vereinstermine, Mannschaftstage ohne Feld).
  Drucken bzw. „Als PDF speichern“ über den Druckdialog des Browsers (`window.print`, eigenes
  `@page`-CSS). Reine Logik in `weekPrint.ts`.

- **Wochenplanung** (`src/features/planning/`, `/planung`, nur Admin, Karte in Verwaltung):
  Wochenwahl `?woche=`, drei Schritte `?tab=`. _Plätze_: Raster Platz × Tag bespielbar/nicht
  (`field_unavailable`, Knopf „Woche“), Warnliste für Buchungen auf gesperrten Plätzen,
  Reihenfolge der Plätze per ↑↓ (`priority`), „Sonstiges eintragen“ (`OtherBookingsCard`:
  Beschreibung mit Vorschlägen `OTHER_SUGGESTIONS` aus `fields/grid.ts`, mehrere Plätze × Tage,
  Von/Bis; legt Buchungen `kind = 'sonstiges'` ohne Mannschaft mit `note` an, Liste der Woche mit
  Löschen; die Trainingsverteilung lässt diese Plätze frei). _Spiele_: alle Spiele der Woche; „Spiel eintragen“
  legt den Termin an und bucht bei Heimspielen das Feld je `field_need` (ganz = beide Hälften in
  Mortin) mit Aufwärmzeit und Kabinen (`assignGameCabins`: Erste Mannschaft 1, Heim 2/3, Gäste 4/5,
  je Ort, belegt bis 30 min nach Ende); „Platz zuweisen“ für vorhandene Spiele; Auswärtsspiele
  verweisen auf `/busse`. _Trainings_: feste Trainingszeiten pflegen; „Woche planen“ (`planWeek`)
  schlägt je Termin einen freien, bespielbaren Platz am gewählten Ort vor (wenigste Möglichkeiten
  zuerst; Belag, den die Mannschaft in den letzten 4 Wochen seltener hatte; dann seltener genutzter
  Platz; dann Priorität; kein automatisches Teilen) und eine Kabine (2–5, Erste Mannschaft 1);
  Vorschläge sind änderbar, „übernehmen“ bucht einzeln und meldet Fehler. Erste Mannschaft =
  Name enthält „Erste“, „1. Mannschaft“ oder „Kampf“ (`isFirstTeam`). `/felder` zeigt nicht
  bespielbare Plätze schraffiert und nicht buchbar.

- **Busübersicht** (`src/features/buses/`, `/busse`, Knopf „🚌 Busübersicht“ im Kalender):
  Monatsansicht für alle; Tage mit reservierten Bussen sind markiert (Handy: 🚌 mit Anzahl, PC:
  Busnamen), ein Tag zeigt die Fahrten mit Zeit und Ziel (Mannschaftstermin verlinkt bzw.
  „Verein: …“). `?tag=YYYY-MM-DD` (alt `?woche=`) wählt den Tag. Gebucht wird in der Termin-Ansicht
  (`EventBusInfo`) bzw. von Admins in der Vereinstermin-Karte; Admins benennen Busse unten um.
- **Vereinstermine** (`src/features/club/`): Admins tragen im Kalender über „+ Vereinstermin“
  Sitzungen, Fortbildungen usw. ein (`ClubEventDialog`, auch bearbeiten/löschen); alle sehen sie im
  Kalender (gelb). Als „wichtig“ markierte erscheinen auf der Startseite unter „Demnächst“
  (`UpcomingCard`: Termine der eigenen Mannschaften der nächsten 7 Tage und wichtige Vereinstermine
  der nächsten 60 Tage, höchstens 8). Die Startseite hat Knöpfe zu Spielberichten und Kalender.
- **Busbuchung beim Termin:** Beim Anlegen eines Auswärtsspiels, Mannschaftstags oder sonstigen
  Termins bietet das Formular „🚌 Bus buchen“ (`BusFields`: Bus, Abfahrt, Rückkehr, ggf. am
  nächsten Tag, Notiz; belegte Busse gesperrt). In der Termin-Ansicht (`EventBusInfo`) können
  Trainer der Mannschaft und Admins Busse buchen, ändern und entfernen. `/busse` listet
  Auswärtsspiele, Mannschaftstage und sonstige Termine.
- **Kalender** (Reiter, `/kalender`, `CalendarPage`): Umschalter Liste (Standard) / Monat
  (`?ansicht=monat`). Liste: Termine des Monats nach Tagen, im laufenden Monat ab heute („Frühere
  Termine … anzeigen“), mit Vereinsterminen. Filter: Trainer „Meine“ oder „Alle Mannschaften“,
  Admins zusätzlich jede Mannschaft einzeln (ohne eigene Mannschaft Standard „Alle“). „+ Termin“
  für Trainer (eigene Mannschaften) und Admins (alle) über `NewEventDialog`.
- **Präsenzen** (Reiter, `/anwesenheit`, `AttendanceListsPage`): alle Mannschaften, eigene zuerst;
  je Mannschaft „Präsenzliste“ (`/anwesenheit/:teamId/auswertung`, Tabelle/Matrix) und
  „Termine & Präsenz“ (`/anwesenheit/:teamId`). Fremde Mannschaften für Trainer „nur lesen“, Admins
  dürfen alle bearbeiten (Rechte über RLS). Der Reiter für die Platzbuchung heißt „Felder“.
- **Termin und Platz verknüpft**: `NewEventDialog` (Kalender und Termine einer Mannschaft) legt den
  Termin an und bucht auf Wunsch Bus und Platz (`FieldPicker`, zeigt belegte Plätze; Buchung mit
  `event_id`, ohne Ende 90 Minuten; Art `spiel`/`training`/`sonstiges` nach Terminart; nicht bei
  Auswärtsspielen). Scheitert Bus oder Platz, bleibt der Termin und der Dialog nennt den Grund. Im
  `BookingDialog` legt eine neue Buchung mit Mannschaft (Training/Spiel) gleich einen Termin an
  (`useBookWithEvent`, Ort „Anlage · Platz“; scheitert die Buchung, wird der Termin wieder
  gelöscht), außer es gibt schon einen passenden Termin (wird verknüpft) oder „Ohne Termin“ ist
  gewählt.
  Wird unter „Felder“ eine verknüpfte Buchung gelöscht, löscht `useDeleteBooking` auch den Termin
  (mit Präsenzen), sofern keine andere Buchung mehr daran hängt; die Rückfrage sagt das an.
  Umgekehrt löscht das Löschen eines Termins seine Platzbuchungen (Fremdschlüssel `event_id`
  `on delete cascade`, Migration `20261220080000_booking_follows_event.sql`). Neue
  Mannschaftsbuchungen gibt es nur mit Termin (neu oder verknüpft).
  Auch „Woche planen“ (Verwaltung → Planung → Trainings) und „Woche kopieren“ legen zu jeder
  Mannschaftsbuchung einen Termin an (`bookLinked` in `fields/api.ts`: vorhandenen überschneidenden
  Termin der Mannschaft verknüpfen, sonst neu anlegen; beim Kopieren wird der Vorbild-Termin mit
  Art, Gegner, Ort übernommen). Ältere Buchungen ohne Termin hat die Migration
  `20261221050000_link_unlinked_bookings.sql` (`link_unlinked_bookings()`) nachträglich verknüpft.
- **Feedback an den Verein** (`src/features/feedback/`, `/feedback`, unter „Mehr“): Trainer schreiben
  an die Admins, optional anonym (dann wird kein Absender gespeichert). Tabelle `feedback`
  (`user_id`, `message`, `done`); RLS: eigenes lesen, Admins lesen alles und setzen `done`
  („✓ Erledigt“, Filter „Erledigte zeigen“) oder löschen es endgültig („🗑 Löschen“ mit Rückfrage,
  `useDeleteFeedback`).
- **Wichtige Dokumente** (`src/features/documents/ClubDocumentsPage.tsx`, `clubDocs.ts`): unter
  „Mehr“ (`/dokumente`). Tabelle `club_documents` (Titel, Datei im Bucket `dokumente` unter
  `wichtig/<id>/`); alle Angemeldeten lesen, nur Admins legen an und löschen (RLS). Erlaubt: PDF
  (direkt anzeigbar), Bilder, Word (.docx), Excel (.xlsx), höchstens 50 MB.
- **Ajax-Turnier**: „Alles zurücksetzen“ löscht Einstellungen, Verteilung, Namen und Ergebnisse
  (auch im Gerätespeicher). Im Kader-Auswahlfeld sehen Trainer nur ihre eigenen Mannschaften,
  Admins alle.
- **Präsenzen**: fremde Mannschaften erscheinen erst nach Klick auf „Weitere Mannschaften“ (wer
  keine eigene Mannschaft hat, sieht gleich alle). Der Reiter „Felder“ heißt jetzt „Feldplan“
  (Seitentitel bleibt „Feldeinteilung“).
- **Training / Trainingsprinzipien** (`src/features/documents/`): Reiter „Training“
  (`TrainingPage`) mit Knopf „Trainingsprinzipien“ oben (`/training/prinzipien`, alte Adresse
  `/training/philosophie` leitet um; `PhilosophyPage`). Das PDF wird mit `PdfViewer`
  (`src/components/pdf/`, pdf.js `pdfjs-dist`, bei Bedarf nachgeladen) direkt in der Seite
  angezeigt, auch am Handy; ebenso PDFs von Trainingsübungen. Das PDF liegt im privaten Storage-Bucket `dokumente`
  (`trainingsphilosophie.pdf`, max. 20 MB, nur PDF; Migration `20261220090000_documents.sql`):
  alle Angemeldeten lesen (Link 1 Stunde gültig, Vorschau ab Tablet-Breite), Admins laden hoch,
  ersetzen und löschen. „Spielberichte“ steht nicht mehr unter „Mehr“ (Startseite hat den Knopf).
- **Trainingsübungen** (`src/features/training/`): im Reiter „Training“ unter der
  Trainingsprinzipien vier Kategorien (`categories.ts`: Minispiele Aufwärmen, 1 gegen 1,
  Spielformen, Abschlussspiele; `/training/:kategorie`, `CategoryPage`). Tabelle `training_units`
  (feste Struktur: Titel, mögliche Prinzipien/Schwerpunkte `principles`, mögliche Anzahl Spieler
  `players`, Material `material`, Ablauf `procedure`, Coaching `coaching`; dazu optional eine Datei;
  Migration `20261221040000_training_unit_structure.sql`; Admins legen an, bearbeiten, löschen); Datei im Bucket `dokumente` unter `training/<id>/…` (PDF, PNG,
  JPG, GIF, WebP, MP4, WebM, max. 50 MB). Bilder/GIFs und Videos werden direkt angezeigt, PDFs
  über „PDF öffnen“. Alle lesen, nur Admins legen an und löschen (Migration
  `20261221010000_training_units.sql`). Seitentitel unter „Felder“ wieder „Feldeinteilung“.
- **Zu-/Absagen zu Vereinsterminen** (`club/ClubRsvp.tsx`, Tabelle `club_event_responses`,
  Migration `20261221020000_club_event_responses.sql`): im Kalender je Vereinstermin „Zusage“ /
  „Absage“ (nochmal tippen nimmt zurück, vergangene Termine gesperrt) und „n Zusagen · m Absagen“
  mit Namen. Alle sehen die Rückmeldungen, ändern nur die eigene. Auch auf der Startseite unter
  „Demnächst“. Admins sehen beim Aufklappen „Geänderte Rückmeldungen“ (Tabelle
  `club_event_response_log`, per Trigger `log_club_response` befüllt, nur Admins lesen; Migration
  `20261221030000_club_response_log.sql`).
- **Ajax-Turnier** (`src/features/ajax/`, `/training/ajax-turnier`): einstellbar sind Spieler,
  1–3 Felder mit eigener Teamgröße (z. B. 4 gegen 4 + 3 gegen 3), Runden und Minuten pro Runde
  (Vorlagen, u. a. Klassiker 12 Spieler · 3 gegen 3 · 6 Runden). `generateSchedule` sucht die
  Verteilung per Simulated Annealing (selten gleiche Mitspieler/Gegner, gleich oft je Feld, Pausen
  gleichmäßig und nicht doppelt hintereinander), danach tauscht `balanceFields` Spiele zwischen
  gleich großen Feldern. Ergebnisse je Spiel eintragen; jeder Spieler bekommt die Tore seines
  Teams als Punkte (`playerPoints`, `ranking`). In den Runden stehen nur die Nummern (Namen in der Punkteliste). Rundenuhr, Spielernamen (frei oder aus einem Mannschaftskader: `RosterPicker`, Kurznamen „Max M.“ über `names.ts`, bei Gleichstand voller Nachname; Nummern der Reihe nach, je Spieler direkt wählbar (tauscht) oder „Nummern zufällig“; setzt die Spieleranzahl), Drucken. Der Stand liegt
  im Browser (`localStorage`, je Gerät), nicht in der Datenbank.
- **Import alter Anwesenheitslisten**: Spalte A Name, B Geburtsdatum, ab C je Einheit; Zeile 1
  Datum (auch Text „05.09.2026“, „Di 08.09.26“), Zeile 2 Art (ausgeschrieben oder Kürzel,
  `eventTypeOf`; Spalte A darf beschriftet sein), ab Zeile 3 Spieler mit 1/E/U, leer oder 0 =
  abwesend (kein Eintrag). Die Import-Seite erklärt den Aufbau mit Beispiel.

- **Spielberichte** (`src/features/reports/`): Bei Spielen (MS, FS, Turnier) tragen die Trainer
  der Mannschaft in der Termin-Ansicht Ergebnis und kurzen Bericht ein (`GameReportCard`, Spalten
  `events.goals_for`, `goals_against`, `report` ≤ 3000 Zeichen; Trigger `set_report_meta` setzt
  `report_updated_at/_by` und verbietet Berichte bei Trainings). `/spielberichte` (Mehr ›
  Spielberichte) zeigt alle Spiele einer Woche mit Wochenüberblick; eine KI-Zusammenfassung wird
  aus `game_report_summaries` angezeigt, sobald sie eingerichtet ist (schreibt nur `service_role`).

## 5. Konventionen

- Vereinsangaben (Name, Logo) in `src/config/club.ts`, Farben als `--color-primary` (Blau #203a90),
  `--color-primary-dark`, `--color-accent` (Grün #0aa043) in `src/index.css`. App-Icons werden aus dem
  Wappen erzeugt (`public/icons/`).

- Ordner nach Features: `src/features/<bereich>/` mit `api.ts` (TanStack-Query-Hooks) und Seiten.
- Oberfläche nur Deutsch; Termine in `Europe/Rome`.
- Datenbankänderungen nur als Migration (`npx supabase migration new <name>`), nie im Dashboard.
  Jede Rechte-Regel bekommt einen pgTAP-Test in `supabase/tests/`.
- Tabellenrechte für die Data API werden explizit vergeben (Migration `20261219220000_explicit_grants.sql`,
  plus Default-Privileges für künftige Tabellen). Neue Supabase-Projekte vergeben sie nicht mehr
  automatisch; ohne sie antwortet die API mit „permission denied“.
- Nach Migrationen `npm run db:types` ausführen und `src/lib/database.types.ts` committen.
- Datenschutz: Echte Vereinsdaten nur im Ordner `data/` (ignoriert), nie committen. Kein
  Service-/Secret-Key im Frontend oder in `.env`-Dateien (CI prüft das).
- Git: Branch pro Phase (`phase-<N>-<name>`), Commit pro Arbeitspaket mit AP-ID; `main` = Produktion.

## 6. Erweiterungspunkte

- **Neuer Bereich in der Navigation:** Eintrag in `src/components/layout/navItems.tsx`, Route in
  `src/router.tsx` unter dem `AppLayout` ergänzen.
- **Neue Tabelle mit Mannschaftsbezug:** Migration mit RLS nach dem Muster von `players`
  (`select` für `authenticated`, schreiben mit `public.is_trainer_of(team_id)`), pgTAP-Test,
  `npm run db:types`, Hooks in `src/features/<bereich>/api.ts`.
- **Neue Rolle (z. B. Spieler, Eltern):** Wert zum Enum `app_role` per Migration hinzufügen,
  Policies erweitern, `RequireAuth` um eine Rollenprüfung ergänzen, Auswahl in `TrainersAdmin`.
- **Neue Terminart:** Wert per Migration zum Enum `event_type` hinzufügen, `npm run db:types`,
  Name/Kürzel/Farbe in `src/features/attendance/eventLabels.ts` (`EVENT_TYPES`, `eventLabel`,
  `eventShort`, `eventColor`, ggf. `isGame`), Kürzel im Import (`TYPE_BY_SHORT` in
  `parseAttendanceSheet.ts`).
- **Neue Kaderrolle:** Enum `squad_role` erweitern, Beschriftungen in `PlayerForm`, `PlayerPage`,
  `AttendancePage`; Reihenfolge in `groupSquad` (`staffOrder`).
- **Weitere Auswertung:** Rohdaten liefert `useAttendanceMatrix`; neue Kennzahlen als reine Funktion
  in `matrixStats.ts` mit Vitest-Test.
- **Weitere Edge Function:** Ordner unter `supabase/functions/`, Validierung als reine Funktion mit
  Vitest-Test, Admin-Prüfung wie in `manage-user`; wird beim Deploy automatisch veröffentlicht.

## 7. Setup & Betrieb

**Lokal entwickeln**

1. Node 22, Docker. `npm ci`.
2. `npx supabase start` (lokale DB, Auth, Mailpit unter http://127.0.0.1:54324).
3. `.env.local` aus `npx supabase status -o env` erzeugen (`VITE_SUPABASE_URL` = API_URL,
   `VITE_SUPABASE_ANON_KEY` = ANON_KEY) – oder `.env.development.example` für das Dev-Projekt nutzen.
4. `npm run dev`; für Einladungen zusätzlich `npx supabase functions serve`.
5. Test-Logins (Seed): `trainer1@example.test`, `trainer2@example.test`, `admin@example.test`,
   Passwort `test1234`.
6. Tests: `npm test` (Vitest), `npx supabase test db` (pgTAP, u. a. `026_complex_scenarios.sql`:
   Doppelbuchungen Bus/Feld, Rechte, Verschieben und Löschen mit Abhängigkeiten), Durchklick-Tests
   in `e2e/` (Playwright, nur lokal, siehe `e2e/README.md`).

**Deployment (automatisch)**

- Push auf `phase-*`-Branch mit Änderungen in `supabase/` → Workflow „Dev-Projekt aktualisieren".
- Push auf `main` → Workflow „Deploy (Produktion)": Prüfungen → Migrationen, Functions und
  Auth-Einstellungen nach `vereinsapp` → Build → Cloudflare Pages.
- Benötigte GitHub-Secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`,
  `DEV_SUPABASE_DB_PASSWORD`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `BACKUP_PASSPHRASE`.

**Ersten Admin anlegen (einmalig)**

Einfachster Weg: GitHub → _Actions_ → „Admin einladen (Notfall / erster Admin)“ → _Run workflow_,
E-Mail und Namen eintragen. Die Person bekommt eine Einladungsmail und ist danach Admin.

Alternativ von Hand:

1. Supabase-Dashboard → _Authentication → Users → Add user → Send invitation_ mit der eigenen
   E-Mail. Der Link führt auf `/passwort-setzen`; dort Passwort vergeben.
2. Dashboard → _SQL Editor_:
   `update public.profiles set role = 'admin', full_name = 'Vorname Nachname' where id = (select id from auth.users where email = 'deine@email');`
3. Ab jetzt lädt dieser Admin alle weiteren Trainer in der App unter _Mehr → Verwaltung → Trainer_ ein.

**Spielerlisten übernehmen (Admin):** _Mehr → Verwaltung → Spielerliste importieren_. Mannschaft
wählen, Excel-Datei (.xlsx, Vereinsformat: Spalte A „Nachname Vorname“, B Geburtsdatum, ab C je
Termin Datum + Kürzel, Zellen 1/E/U) auswählen, ggf. Tabellenblatt wählen, Vorschau und Hinweise
prüfen, Namen korrigieren, Häkchen „Bisherige Anwesenheit mitübernehmen“ setzen oder entfernen,
„… Personen übernehmen“. Die Datei bleibt auf dem Gerät; echte Listen nie ins Repo legen.

**Datensicherung:** Workflow „Datensicherung (Produktion)" läuft sonntags 03:00 UTC und legt einen
mit `BACKUP_PASSPHRASE` verschlüsselten Dump als Artefakt ab (30 Tage). Entschlüsseln:
`gpg -d backup.tar.gz.gpg > backup.tar.gz`. Einspielen: `psql <DB-URL> -f backup/roles.sql -f
backup/schema.sql -f backup/data.sql` (nur in ein leeres Projekt).

**Pausiertes Projekt:** Supabase pausiert Gratis-Projekte nach 7 Tagen ohne Nutzung. Im Dashboard
„Restore project" klicken; Daten bleiben erhalten.

## 8. Offene Punkte / bekannte Einschränkungen

- Feldeinteilung: Annahmen (beim Nutzer nachgefragt): Moos-Plätze sind je ein ganzes Feld; das
  graue Kästchen belegt den Platz; Teilen durch Admin und (in freigegebenen Wochen, seit 22.12.)
  Trainer, max. 3 Mannschaften. Spalten
  „Spiele auf anderen“, „Reservierung Bus“, „Sonstiges“ des Excel sind nicht übernommen. Übernahme
  der Hinrunde aus dem Excel (AP-3.7) ist optional und noch offen.
- Wochenplanung (Annahmen, beim Nutzer nachgefragt): Bespielbarkeit je Platz und Tag; ein
  Training belegt einen Platz (in Mortin eine Hälfte); Trainingskabinen automatisch 2–5; Busse
  heißen vorerst „Bus 1–3“. Ändert der Admin im Vorschlag den Platz, wird die Kabine nicht neu
  berechnet. Import der Spielpläne aus PDF (AP-3b.5) folgt später.

- Spielerlisten-Import: Namen werden als „Nachname Vorname“ gelesen (erstes Wort = Nachname);
  Doppelnamen bitte in der Vorschau korrigieren. Neu angelegte Termine aus dem Import haben 17:00 als
  Startzeit; Termine am selben Tag werden ergänzt statt doppelt angelegt.
- Bei einem Teilfehler des Imports bleiben bereits angelegte Spieler bestehen (ein erneuter Import
  legt sie nicht doppelt an).

- Saisonen lassen sich in der Oberfläche nur anlegen, nicht umbenennen (Review-Befund, gering).
- Das Wappen liegt nur in 205 × 300 px vor; für schärfere App-Icons eine größere Version (ab 512 px) einspielen.
- E-Mail-Vorlagen (Einladung, Passwort) sind noch Supabase-Standard (englisch).
- Browser-Klickpfade, Installations- und Lighthouse-Prüfung nach dem ersten Deployment nachholen.
- Siehe auch die Nicht-Ziele in `PLAN.md`, Abschnitt 2.
