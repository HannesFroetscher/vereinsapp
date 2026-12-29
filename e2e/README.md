# Durchklick-Tests (Playwright, nur lokal)

Diese Skripte klicken die App wie Trainer und Admin durch und prüfen das Ergebnis direkt in der
lokalen Datenbank. **Nie gegen Produktion ausführen** – sie legen Testdaten an und löschen sie.

Voraussetzungen: lokaler Supabase-Stack (`npx supabase start`), `npm run dev` auf Port 5173,
`psql` im Pfad. Vor jedem Skript die Datenbank zurücksetzen und die Woche ab 28.12.2026 öffnen:

```bash
npx supabase db reset
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres \
  -c "insert into field_open_weeks(week_start) values ('2026-12-28') on conflict do nothing"
node e2e/termine-bus-platz.cjs
```

| Skript                            | Inhalt                                                                                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `termine-bus-platz.cjs`           | Termine/Spiele mit Bus und Platz, Doppelbuchungen, Verschieben (Platz und Bus ziehen mit), Löschen, Rechte                                                    |
| `spieler-serie-vereinstermin.cjs` | Spieler anlegen/ändern/inaktiv/löschen, Kapitän doppelt, Trainingsserie ändern/löschen ab hier, Vereinstermin mit Bus                                         |
| `feldwuensche.cjs`                | Feldwünsche in nicht freigegebener Woche (Feldplan und Termin), zwei Wünsche gleichzeitig, belegtes Feld buchen mit Hinweis, Feldanfragen bestätigen/ablehnen |
| `start-bearbeiten.cjs`            | Termine auf der Startseite bearbeiten (Trainer), Vereinstermine (Admin)                                                                                       |
| `buchen-verknuepft.cjs`           | Feld ↔ Termin: Buchen über Feldplan und „+ Termin“, Ändern/Verschieben auf beiden Seiten, geschlossene Woche → Wunsch, Löschen                                |
| `platz-bearbeiten.cjs`            | „Termin bearbeiten“: Platz ändern (fest, Wunsch), St. Leonhard, Platz entfernen                                                                               |
| `busse-veo-woche.cjs`             | Weiterer Bus übernimmt Zeiten, Veo-Kamera reservieren/freigeben, Feldplan als Woche                                                                           |
| `planung-teilen.cjs`              | Wochenplanung: Platz automatisch und bei der Platzwahl teilen                                                                                                 |
| `feldplan-zeiten.cjs`             | Feldplan ab 9:00, 16:00 beim Öffnen links (Handy und PC), scrollbar                                                                                           |
| `bus-veo-bearbeiten.cjs`          | Termin bearbeiten: Bus ändern/hinzufügen/entfernen, Kamera freigeben/reservieren                                                                              |
| `praesenz-sortierung.cjs`         | Präsenzliste nach Anwesenheit sortiert, Name wählbar, Matrix gleich, Kennzahl TOP 8                                                                           |
| `wochenwechsel-kabinen.cjs`       | Feldplan-Wochenwechsel oben/Montag, Wochenplanung ohne automatische Kabinen                                                                                   |
| `feldplan-heute.cjs`              | Feldplan: Knopf „Heute“ springt zur aktuellen Woche und zum heutigen Tag                                                                                      |
| `logbuch-profile.cjs`             | Profil anlegen (Betreuer), Rolle ändern, löschen; Logbuch mit Filtern und Nachladen (braucht die Edge Function `manage-user`)                                 |
| `feldplan-admin.cjs`              | Feldplan als Admin: vierte Belegung, Sperre, nicht bespielbar, Wochen-Ausdruck                                                                                |
| `ganzes-feld.cjs`                 | Spiele auf ganzem Feld (Trainer): Feldplan und „+ Termin“, fest und als Wunsch, Bearbeiten, Löschen, eine Anfrage und eine Mitteilung je Spiel                |
