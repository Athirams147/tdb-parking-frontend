# TDB Pilgrim Parking

Mobile-first parking application for Travancore Devaswom Board pilgrims.
The initial scaffold contains the application shell and development tools.

## Local setup

Use Node.js 24 and npm 11 (tested with Node.js 24.16.0 and npm 11.13.0).
From the repository root, run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually http://localhost:5173/.
No backend, credentials or environment variables are required.

## Checks

| Command | Purpose |
| --- | --- |
| `npm test` | Run Vitest once with React Testing Library and jsdom |
| `npm run test:watch` | Run tests interactively during development |
| `npm run lint` | Check source files with Oxlint |
| `npm run build` | Type-check with strict TypeScript and build into `dist/` |
| `npm run preview` | Serve the production build locally after building |

## Project layout

- `src/main.tsx` mounts React in Strict Mode.
- `src/App.tsx` contains the application shell and Lucide parking icon.
- `src/index.css` defines Tailwind theme colors and keyboard focus styles.
- `src/App.test.tsx` checks the page landmarks and heading.
- `src/test/setup.ts` registers DOM assertions and cleans up after each test.
