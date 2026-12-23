# TDB Pilgrim Parking

Mobile-first parking application for Travancore Devaswom Board pilgrims.
Choose a parking ground and date, select a start time and book one space per vehicle.

## Trying the booking flow

Select tomorrow at 6 AM IST. Choose three spaces and use sample details such as
Anu, 9876543210 and KL01AB1234, KL01AB1235, KL01AB1236. After confirmation
the selected window drops from ten spaces to seven. Use fictional data only.

- The three grounds and their capacities are illustrative. The seven dates start
  on the day the app loads in India. Refreshing resets all in-memory bookings.
- Enter a name containing a letter and a 10-digit Indian mobile number starting
  with 6–9, optionally prefixed by +91. Use standard state registrations with
  four final digits or BH registrations like 24 BH 1234 AA. Spaces, hyphens
  and letter case are ignored when checking for duplicates in one booking.
- Each mock call takes 200–1500 ms and has a 20% chance of failing. Retry on
  network errors. To change the rate, pass a probability from 0 to 1 to
  `createMockApi({ failureRate: 0 })` in `src/api/mockApi.ts`.
  Tests use independent stores with no delay and controlled failures.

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

## Language and keyboard access

Use the header button to switch between English and Malayalam. The browser
remembers the choice when local storage is available. Both languages use
Indian Standard Time. The URL shares only the ground and date.

1. Press Tab to reach Parking ground and use the arrow keys to choose a ground.
2. Tab to Parking date and choose tomorrow. Wait for the time slots to load.
3. Tab to an available slot and press Space. Full and started slots are skipped.
4. Continue with Tab through name, mobile number, space count and one registration
   per vehicle. Use Shift+Tab to go back.
5. Press Enter on Book parking. A successful booking focuses the confirmation
   heading. After a network error, retry with the same details.

## Project layout

- `src/main.tsx` mounts React in Strict Mode.
- `src/App.tsx` connects ground and date selection to the daily booking flow.
- `src/features/parking/` contains the selectors, window cards and booking form.
- `src/features/bookings/` handles phone lookup, cancellation and rollback.
- `src/i18n/translations.ts` provides English and Malayalam interface text.
- `src/api/` owns mock data and reservations. `src/utils/` shares validation and IST formatting.
- `src/index.css` defines Tailwind theme colors and keyboard focus styles.
- `src/App.test.tsx` checks user interactions. `src/api/mockApi.test.ts` checks reservation rules.
- `src/test/setup.ts` registers DOM assertions and cleans up after each test.

## Assessment pull requests

- [P1 — Parking windows and booking](https://github.com/Athirams147/tdb-parking-frontend/pull/1)
- [P2 — Shareable filters](https://github.com/Athirams147/tdb-parking-frontend/pull/2)
- [P3 — Safe submit](https://github.com/Athirams147/tdb-parking-frontend/pull/3)
- [P4 — My Bookings](https://github.com/Athirams147/tdb-parking-frontend/pull/4)
