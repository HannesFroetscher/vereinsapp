# Datei-Map: Vereinsapp

_Stand: 2026-12-19_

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
