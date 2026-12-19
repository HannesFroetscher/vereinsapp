# Vereinsapp

Progressive Web App für die Trainer des Fußballvereins: Anwesenheit, Feldeinteilung,
Trainingsphilosophie und Trainingsinhalte. Läuft am Smartphone (installierbar) und im PC-Browser.

Der Projektplan steht in [PLAN.md](PLAN.md), die Datei-Übersicht in
[reference_file_map.md](reference_file_map.md).

## Voraussetzungen

- Node.js 22 (siehe `.nvmrc`) und npm

## Befehle

| Befehl              | Zweck                                         |
| ------------------- | --------------------------------------------- |
| `npm ci`            | Abhängigkeiten installieren                   |
| `npm run dev`       | Entwicklungsserver auf http://localhost:5173  |
| `npm run build`     | Typprüfung und Produktions-Build nach `dist/` |
| `npm run preview`   | Produktions-Build lokal ansehen               |
| `npm run lint`      | Linter (oxlint)                               |
| `npm run typecheck` | TypeScript-Prüfung                            |
| `npm test`          | Tests (Vitest)                                |
| `npm run format`    | Code mit Prettier formatieren                 |

## Datenschutz

Echte Vereinsdaten (Excel-Listen, Exporte) gehören in den Ordner `data/` und werden nie
committet (`.gitignore`).
