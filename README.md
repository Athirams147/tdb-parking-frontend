# TDB Pilgrim Parking

Mobile-first parking application for Travancore Devaswom Board pilgrims.

[View the changelog for all six pull requests](CHANGELOG.md)

## Multi-temple parking

This branch extends the assessment with an illustrative temple parking directory.
The locations, timings and capacities are examples. Use fictional data only.

1. Choose **Sign in** and enter Anu and 9876543210. This is a browser
   profile, with no identity verification. Anyone using this number in the same
   browser can see and cancel the saved bookings.
2. Choose Vaikom, West Gate, tomorrow at 6 AM IST, and book KL01AB1234.
3. Refresh. My Bookings lists the visit. Try the same time at Ettumanoor.
   The three-hour interval is blocked for this profile across all temples.
4. Choose another time or day. Both visits appear in chronological order.
   Cancel one and verify its time becomes available again.
5. Book a future slot today to show an in-app reminder. The open page checks
   every 30 seconds and on focus, including 30 minutes before the start and
   15 minutes before the end. No background push or SMS is sent.

The session is stored in sessionStorage. Signing out hides the trips and clears
the session. Signed-in bookings and receipts remain in localStorage on this
browser origin. Clear site data to reset them. Use a single tab for the demo.

### Choose a numbered space

Select Nilamel, tomorrow, Car and 6 AM. Switch between Ground floor and
First floor to see the free counts and numbered spaces. Parked vehicles mark
unavailable bays. Choosing an available bay opens the Sign in dialog for guests.
After sign-in, choose one space per vehicle on the same floor, enter registrations
and submit. My Bookings shows the assigned floor and bay after refresh.
Bike and car parking have separate levels of inventory. Buses use a separate
ground-level area. These are sample layouts, not verified site plans.
Guests can still book without choosing a particular bay via automatic allocation.

### Download a parking pass

Signed-in users can choose **Download pass (PDF)** after confirmation or in
**My Bookings** until the parking window ends. The PDF includes vehicle
registrations. Its offline QR contains the reference, location, date, IST
times, vehicle category and bay numbers. It excludes names, phone numbers and
registration numbers. Scanning displays sample information only. It cannot
verify a live reservation or authorize entry. Previously downloaded copies
remain on the device after cancellation.

## Trying the booking flow

Select tomorrow at 6 AM IST. Choose three spaces and use sample details such as
Anu, 9876543210 and KL01AB1234, KL01AB1235, KL01AB1236. After confirmation
the selected window drops from ten spaces to seven. Use fictional data only.

- The seven dates start on the day the app loads in India. Guest bookings
  remain in memory and reset on refresh.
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
- [P5 — Accessibility and Malayalam](https://github.com/Athirams147/tdb-parking-frontend/pull/5)
