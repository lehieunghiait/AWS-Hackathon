# Performance Test Instructions

## Purpose
Confirm the system holds up under its expected load.

## Status: Not applicable

`docs/requirements.md` sets no performance target. The shop runs on the owner's computer for one owner and the customers using that computer, with 10 sample products. The Non-Functional Requirements stage was skipped in the approved execution plan for this reason, and no load tests were run.

## Observed timings (from the verification run, not a load test)
- `npm test` (Vitest, pytest, Playwright including server start-up): 18 seconds
- Vite production build of the frontend: under 1 second (362 kB JavaScript, 113 kB gzipped)
- Pages load in the Playwright runs within the default 5-second assertion timeouts

## If performance becomes a requirement
1. Set targets (for example response time of `GET /api/products` and `POST /api/orders`)
2. Measure with a load tool against `npm run dev` or a production server
3. Tune the slow parts and measure again
