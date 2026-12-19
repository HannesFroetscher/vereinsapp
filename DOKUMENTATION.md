# Vereinsapp – Dokumentation

_Stand: 2026-12-19 · Bezieht sich auf: PLAN.md (Version 1), Phase 1 abgeschlossen_

## 1. Überblick

Die Vereinsapp ist eine Progressive Web App (PWA) für die Trainer des Fußballvereins. Sie läuft im
Browser am PC und lässt sich am Smartphone auf den Homescreen installieren. Version 1 umfasst
Anmeldung nur per Einladung, Mannschaften und Spielerlisten, Verwaltung (Trainer, Saisonen,
Mannschaften) und folgt in den nächsten Phasen um Anwesenheit, Feldeinteilung, Trainingsphilosophie
und Trainingsinhalte.

- Produktion: https://vereinsapp-1sq.pages.dev (Supabase-Projekt `vereinsapp`, Ref `rjulkgxjxjzzqnbpucyi`)
- Entwicklung: Supabase-Projekt `vereinsapp-dev` (Ref `wbivpvhudmsiiphwutjy`) bzw. lokal per Supabase CLI
- Einstieg im Code: `src/main.tsx` → `src/App.tsx` → `src/router.tsx`

## 2. Architektur

```
Browser (React-App, PWA)
   │  supabase-js mit öffentlichem Publishable Key + Token des angemeldeten Nutzers
   ▼
Supabase (Frankfurt)
   ├─ Auth            Anmeldung, Einladungen, Passwort zurücksetzen
   ├─ PostgREST       Tabellen-Zugriff; jede Zeile geschützt durch Row Level Security
   │     └─ Postgres  Tabellen, RLS-Policies, Hilfsfunktionen is_admin(), is_trainer_of()
   └─ Edge Functions  invite-trainer (braucht den Service-Key, prüft Admin selbst)

GitHub Actions ──► Supabase (Migrationen, Functions, Auth-Einstellungen)
               └─► Cloudflare Pages (statische App aus dist/)
```

Es gibt keinen eigenen Server. Alle Rechte setzt die Datenbank durch; die Oberfläche blendet
Knöpfe nur zusätzlich aus.

## 3. Datenmodell

| Tabelle | Zweck | Wichtige Spalten |
|---|---|---|
| `seasons` | Saisonen, genau eine ist aktuell | `name`, `starts_on`, `ends_on`, `is_current` (Unique-Index: nur eine `true`) |
| `teams` | Mannschaften einer Saison | `season_id`, `name`, `sort_order` |
| `profiles` | Ein Profil je Auth-Nutzer (per Trigger angelegt) | `id` = `auth.users.id`, `full_name`, `role` (`trainer` / `admin`) |
| `team_trainers` | Zuordnung Trainer ↔ Mannschaft (n:m) | `team_id`, `profile_id` |
| `players` | Spieler einer Mannschaft | `first_name`, `last_name`, `birth_date`, `captain_role` (`C`/`VC`, je Mannschaft max. eins), `is_active` |

**Rechte (RLS):** Angemeldete lesen alle Tabellen. Schreiben: `seasons`, `teams`,
`team_trainers` nur Admins; `players` nur Trainer der Mannschaft (`is_trainer_of(team_id)`) oder
Admins; `profiles` eigener Name bzw. Admin; Rollen ändern nur Admins (Trigger
`protect_profile_role`). Nicht angemeldete (`anon`) sehen nichts.

**Funktionen:** `is_admin()`, `is_trainer_of(team_id)` (security definer), `set_current_season(id)`
(security invoker, nur Admin, schaltet atomar um), `handle_new_user()` (Trigger auf `auth.users`).

## 4. Komponenten im Detail

- **Auth** (`src/features/auth/`): `AuthProvider` hält Sitzung und Profil, leert beim Abmelden den
  Daten-Cache. `useAuth()` liefert `{ state, isAdmin, signOut, reloadProfile }`. `RequireAuth`
  schützt Routen (optional `adminOnly`). Seiten: `/login`, `/passwort-vergessen`, `/passwort-setzen`
  (Ziel von Einladungs- und Zurücksetzen-Links).
- **Layout** (`src/components/layout/`): `AppLayout` mit `BottomNav` (Handy) bzw. `SideNav` (PC);
  die Bereiche stehen in `navItems.tsx`.
- **UI-Bausteine** (`src/components/ui/`): `Button`, `Card`, `Page`, `PageHeader`, `EmptyState`,
  `Spinner`, `form.tsx` (`Field`, `inputClass`, `ErrorText`).
- **Mannschaften** (`src/features/teams/`): Startseite mit eigenen Mannschaften, `/mannschaften`,
  `/mannschaften/:teamId` mit Spielerliste. Hooks in `api.ts` (`useTeams`, `useMyTeamIds`,
  `useCanEditTeam`, `usePlayers`, `useSavePlayer` …).
- **Verwaltung** (`src/features/admin/`): `/admin`, `/admin/trainer` (einladen, zuordnen, Rollen),
  `/admin/mannschaften`, `/admin/saisonen`. Einladen ruft die Edge Function `invite-trainer`.
- **Edge Function** `supabase/functions/invite-trainer/`: prüft den Aufrufer per Auth-API und
  `rpc/is_admin`, validiert (`validate.ts`), lädt per `/auth/v1/invite` ein, setzt Rolle und
  Mannschaften. Ohne externe Abhängigkeiten; `verify_jwt` ist aus, weil die Function selbst prüft.

## 5. Konventionen

- Vereinsangaben (Name, Logo) in `src/config/club.ts`, Farben als `--color-primary` (Blau #203a90),
  `--color-primary-dark`, `--color-accent` (Grün #0aa043) in `src/index.css`. App-Icons werden aus dem
  Wappen erzeugt (`public/icons/`).

- Ordner nach Features: `src/features/<bereich>/` mit `api.ts` (TanStack-Query-Hooks) und Seiten.
- Oberfläche nur Deutsch; Termine in `Europe/Rome`.
- Datenbankänderungen nur als Migration (`npx supabase migration new <name>`), nie im Dashboard.
  Jede Rechte-Regel bekommt einen pgTAP-Test in `supabase/tests/`.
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
- **Weitere Edge Function:** Ordner unter `supabase/functions/`, Validierung als reine Funktion mit
  Vitest-Test, Admin-Prüfung wie in `invite-trainer`; wird beim Deploy automatisch veröffentlicht.

## 7. Setup & Betrieb

**Lokal entwickeln**
1. Node 22, Docker. `npm ci`.
2. `npx supabase start` (lokale DB, Auth, Mailpit unter http://127.0.0.1:54324).
3. `.env.local` aus `npx supabase status -o env` erzeugen (`VITE_SUPABASE_URL` = API_URL,
   `VITE_SUPABASE_ANON_KEY` = ANON_KEY) – oder `.env.development.example` für das Dev-Projekt nutzen.
4. `npm run dev`; für Einladungen zusätzlich `npx supabase functions serve`.
5. Test-Logins (Seed): `trainer1@example.test`, `trainer2@example.test`, `admin@example.test`,
   Passwort `test1234`.
6. Tests: `npm test` (Vitest), `npx supabase test db` (pgTAP).

**Deployment (automatisch)**
- Push auf `phase-*`-Branch mit Änderungen in `supabase/` → Workflow „Dev-Projekt aktualisieren".
- Push auf `main` → Workflow „Deploy (Produktion)": Prüfungen → Migrationen, Functions und
  Auth-Einstellungen nach `vereinsapp` → Build → Cloudflare Pages.
- Benötigte GitHub-Secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`,
  `DEV_SUPABASE_DB_PASSWORD`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `BACKUP_PASSPHRASE`.

**Ersten Admin anlegen (einmalig)**

Einfachster Weg: GitHub → *Actions* → „Admin einladen (Notfall / erster Admin)“ → *Run workflow*,
E-Mail und Namen eintragen. Die Person bekommt eine Einladungsmail und ist danach Admin.

Alternativ von Hand:
1. Supabase-Dashboard → *Authentication → Users → Add user → Send invitation* mit der eigenen
   E-Mail. Der Link führt auf `/passwort-setzen`; dort Passwort vergeben.
2. Dashboard → *SQL Editor*:
   `update public.profiles set role = 'admin', full_name = 'Vorname Nachname' where id = (select id from auth.users where email = 'deine@email');`
3. Ab jetzt lädt dieser Admin alle weiteren Trainer in der App unter *Mehr → Verwaltung → Trainer* ein.

**Datensicherung:** Workflow „Datensicherung (Produktion)" läuft sonntags 03:00 UTC und legt einen
mit `BACKUP_PASSPHRASE` verschlüsselten Dump als Artefakt ab (30 Tage). Entschlüsseln:
`gpg -d backup.tar.gz.gpg > backup.tar.gz`. Einspielen: `psql <DB-URL> -f backup/roles.sql -f
backup/schema.sql -f backup/data.sql` (nur in ein leeres Projekt).

**Pausiertes Projekt:** Supabase pausiert Gratis-Projekte nach 7 Tagen ohne Nutzung. Im Dashboard
„Restore project" klicken; Daten bleiben erhalten.

## 8. Offene Punkte / bekannte Einschränkungen

- Saisonen lassen sich in der Oberfläche nur anlegen, nicht umbenennen (Review-Befund, gering).
- Das Wappen liegt nur in 205 × 300 px vor; für schärfere App-Icons eine größere Version (ab 512 px) einspielen.
- E-Mail-Vorlagen (Einladung, Passwort) sind noch Supabase-Standard (englisch).
- Browser-Klickpfade, Installations- und Lighthouse-Prüfung nach dem ersten Deployment nachholen.
- Siehe auch die Nicht-Ziele in `PLAN.md`, Abschnitt 2.
