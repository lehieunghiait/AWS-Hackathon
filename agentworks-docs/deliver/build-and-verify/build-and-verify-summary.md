# Build and Verify Summary

Verified on 2026-12-05 (07:27Z, 14:27 +0700) at code commit `54f5648` plus two fixes made during verification (listed below). Scope: the approved mandatory scope; no Extra is approved, so none was verified. Only checks that were actually run are reported.

## Build Status
- **Build tools**: npm 11.6.2 (Node 25.2.1) and uv 0.13.13 (CPython 3.12.13)
- **Build status**: Success
- **Fresh install**: a clean `git clone` of `54f5648` in a temporary folder: `npm install` exit 0 in 2 s; `postinstall` ran `uv sync` ("Creating virtual environment at: .venv", "Installed 23 packages")
- **Start-up**: `npm run dev` in that clone started the API on `127.0.0.1:8000` and Vite on `127.0.0.1:5173`; the first start created `backend/data/shop.db` with the 10 sample products and 0 orders
- **Type check and bundle**: `npm run typecheck --workspace frontend` OK; `npm run build --workspace frontend` OK in 0.55 s (362.5 kB JS, 112.9 kB gzipped; `dist/` removed afterwards)

## Test Execution Summary

### Unit Tests
- **Vitest**: 42 passed, 0 failed (8 files)
- **pytest**: 69 passed, 0 failed (10 seed, 21 rules, 16 orders, 22 products, with parametrized cases)
- **Coverage**: not measured
- **Status**: Pass

### Integration Tests
- **API to database**: covered by the 69 pytest tests (real SQLite file per test). Pass
- **Startup, persistence, reset with the real commands**: run in the clean clone. Pass (see SC1 and SC6)
- **Status**: Pass

### Performance Tests
- **Status**: N/A, no performance requirement (see `performance-test-instructions.md`)

### Additional Tests
- **E2E (Playwright, installed Chrome via `channel: 'chrome'`)**: 12 passed, 0 failed (`store` 7, `admin` 5); started its own API (8001, `e2e.db` reset) and Vite (5174) with no dev server running and no browser download
- **Full `npm test`**: exit code 0 in 18 s, run twice (before and after the fixes)
- **Contract tests**: N/A (single unit)
- **Security tests**: N/A (Security addon disabled; no sign-in by design)

### Test isolation
`backend/data/shop.db` SHA-256 prefix `ed9e04691f8cb75a` and time 10:55:32 were the same before and after both `npm test` runs. pytest writes only temporary files; Playwright writes only `backend/data/e2e.db`.

## Success Criteria (docs/requirements.md)

The browser checks below come from a scripted Chrome walkthrough of `npm run dev` in the clean clone, so the user's `shop.db` was not touched.

| SC | Criterion | Status | Evidence | Remaining issues |
|---|---|---|---|---|
| 1 | `npm install` then `npm run dev` starts the app; home shows the 10 devices with the right photo, price, grade, battery | PASS | Fresh clone: both commands succeeded. Home in Chrome: 10 cards; prices 14.900.000 ₫, 8.900.000 ₫, 7.500.000 ₫, 13.500.000 ₫, 4.900.000 ₫, 1.900.000 ₫, 5.900.000 ₫, 12.900.000 ₫, 190.000 ₫, 2.900.000 ₫ (same as the seed); grades A, B, C, A, B, Parts, A, B, A, B with meanings; battery 92, 85, 78, 89, 84, 61, 95, 88 % and none for the 2 accessories; 10 of 10 photos loaded from `/images/<seed file>`. E2E `storefront` test 1 | None |
| 2 | Search by name and the category and grade filters give the right results | PASS | "MACBOOK" gives MacBook Air M1; "sạc" gives Sạc USB-C 20 W; Tablet gives iPad 10.2 inch thế hệ 9 and Samsung Galaxy Tab S8 Ultra; grade C gives Dell XPS 13; clear gives 10. 10 Vitest tests in `catalog.test.ts` on the seed file; E2E `storefront` test 2 | None |
| 3 | Buy end to end; order code shown; stock goes down; order shows in admin | PASS | iPhone 13 Pro (stock 3): add 2, header 2; cart +1, header 3; empty checkout shows 4 field errors and creates 0 orders; placed `TO-000001`, total 40.500.000 ₫, cart 0; product page then shows Sold out; admin orders first row `TO-000001`, Lê Thị Cúc, 40.500.000 ₫, New. E2E: ThinkPad stock 6 to 4 with confirmation code and total; admin orders newest first | None |
| 4 | Shipping and total follow the rules; sold-out devices and quantities above stock can't be bought | PASS | pytest: 499.999 ₫ gives 30.000 ₫ shipping, 500.000 ₫ and above give 0; 1 charger 190.000 + 30.000 = 220.000 ₫; 3 chargers 570.000 ₫ free. Above stock and sold out give 409 with no order and no stock change. Chrome: cart quantity stops at the stock (typed 9 shows 3); 3 × 13.500.000 = 40.500.000 ₫, shipping 0 ₫; ordering the sold-out iPhone through the API gives 409 "iPhone 13 Pro is sold out." | None |
| 5 | Owner adds and edits products, including grade and battery; the store shows the change at once | PASS | Chrome: AirPods Pro grade B to A and price 2.900.000 to 2.800.000 ₫ shown on the store card right after saving. E2E: added Lenovo ThinkPad X1 Carbon (store shows 11 devices, 90 %, 12.500.000 ₫); edited iPad grade, battery, price, stock 0 (store shows Light wear, 80 %, 5.500.000 ₫, Sold out). 22 pytest validation tests | None |
| 6 | Every change survives a restart; `npm run seed` brings back the sample data | PASS | Clone: after the walkthrough (1 order, iPhone stock 0, AirPods edited), `npm run dev` was stopped and started again: 1 order, iPhone stock 0, AirPods 2.800.000 ₫ still there. `npm run seed`: "10 sample products loaded, all orders deleted"; after another start: 10 of 10 products equal the seed file, 0 orders. pytest `test_data_survives_a_restart`, `test_reset_...` | None |
| 7 | `npm test` passes, with tests for shipping and for stock; no errors in the browser console | PASS | `npm test` exit 0 (Vitest 42, pytest 69, Playwright 12). Shipping and stock tests in `test_rules.py` and `test_orders.py`. Console: walkthrough over home, filters, product, cart, checkout, confirmation, admin orders, admin products, admin form, credits, a 404 page and an empty checkout recorded 0 console errors or warnings, 0 page errors and 0 failed requests (Google Fonts requests excluded by rule; none failed). Every E2E UI test also fails on console errors | None |
| 8 | The interface follows `docs/BRAND.md` | PASS | Computed styles in Chrome: page `#F0F4F5`, text Midnight `#073B4C`, white cards with 16 px radius and no border; grade badges Sea Green `#06D6A0`, Marigold `#FFC145`, Coral `#F78C6B`, Cerulean `#118AB2` (the brand's order); Sold out in Raspberry `#EF476F` with white text. Fonts loaded from Google Fonts: Instrument Sans (headings, body), Instrument Serif italic (tagline), JetBrains Mono (prices, numbers, codes). No one-edge borders, no gradients, no exclamation marks, money always with ₫, darkened inks for small text. Screenshots of home, product, cart, confirmation, admin pages reviewed | Brand fit is partly a visual judgement; the owner should look at the pages once |

## Fixes Made During Verification
1. **Quantity picker** (`frontend/src/components/QuantityInput.tsx`): typing a number above the stock when the quantity was already at the stock left the typed number in the field (the cart value itself stayed correct, and the backend would have refused more than the stock). Root cause: the field text was only refreshed when the value changed. Fix: the field shows the limited value at once. Added `frontend/tests/QuantityInput.test.tsx` (4 tests). Rerun: pass.
2. **Photo boxes** (`frontend/src/index.css`): tall photos stretched their box past 4:3, so the home cards had uneven photo heights. Fix: `overflow: hidden` on the 4:3 box. Measured in Chrome: all 10 photo boxes 275 × 206 px.

## Known Limitations (by design or out of scope)
- The cart lives in browser memory: a page refresh empties it (keeping it is an Extra).
- Phone and email formats are not checked; only the four fields being filled is required (format checks are an Extra).
- Fonts come from Google Fonts; without internet the app uses system fonts and still works.
- Two products added at the very same moment could get the same new id; one save would then fail and can be retried (one owner on one computer).

## Overall Status
- **Build**: Success
- **All tests**: Pass
- **Success criteria**: 8 of 8 PASS
- **Ready for Operate**: Yes (Operate is a placeholder; next project step is the Submission checkpoint)

## Next Steps
Ready to move ahead. Next is the Submission checkpoint: `SUBMISSION.md`, the `docs/` and `seed/` check against `b743bbe`, the final commit and push.

## Change Request CR-01 Verification (Extras E1, 2026-12-05T07:59:33Z)

Scope: E1.1, E1.2, E1.3 (approved 2026-12-05T07:47:34Z). Code: working tree on top of `54f5648`, not yet committed.

### Test run
`npm test` exit 0 in 23 s: Vitest 59 passed, pytest 94 passed, Playwright 18 passed in installed Chrome. It was run while the user's `npm run dev` was running, which also verifies that the test servers no longer collide with the dev server. `backend/data/shop.db` checksum unchanged.

### Acceptance criteria
| ID | Status | Evidence |
|---|---|---|
| AC-E1-1 | PASS | Vitest: price low to high is d09, d06, d10, d05, d07, d03, d02, d08, d04, d01; high to low is the reverse |
| AC-E1-2 | PASS | Vitest and Chrome: Phone + price low to high gives Fairphone 4, Google Pixel 6, iPhone 13 Pro; search "pro" + high to low gives iPhone 13 Pro, AirPods Pro thế hệ 2 |
| AC-E1-3 | PASS | Vitest and Chrome: battery high to low starts with iPad (95 %), low to high with Fairphone 4 (61 %); both end with the two accessories |
| AC-E2-1 | PASS | Chrome: 2 × Pixel 6, refresh: header 2; cart shows Google Pixel 6, quantity 2, subtotal and total 9.800.000 ₫ from the backend; stored value is `[{"product_id":"d05","quantity":2}]` |
| AC-E2-2 | PASS | Chrome: stored `{not json` gives 10 devices, header 0, stored value removed, no console errors; Vitest: unreadable, wrong shape, bad entries, broken storage |
| AC-E2-3 | PASS | Chrome: stored 5 × iPhone 13 Pro and an unknown product: "Only 3 left..." and "Device no longer available"; checkout disabled until the unknown line is removed and the quantity lowered to 3 |
| AC-E2-4 | PASS | Chrome: order placed, refresh: confirmation still shown, header 0, stored value gone, exactly one order for that customer |
| AC-E3-1 | PASS | pytest and Vitest: `0901234567`, `0123456789`, `buyer@example.com`, `first.last+shop@mail.example.vn` accepted; API order with trimmed ` 0901234567 ` stored as `0901234567` |
| AC-E3-2 | PASS | pytest and Vitest: `9012345678`, `090123456`, `09012345678`, `09012abc67`, `+84901234567`, `090 123 4567`, `0９01234567` refused (pytest also `090-123-4567`) |
| AC-E3-3 | PASS | pytest and Vitest: `buyer`, `buyer@`, `@example.com`, `buyer@example`, `buyer@.com`, `buy er@example.com`, `a@b@example.com` refused (pytest also `buyer@example.`) |
| AC-E3-4 | PASS | pytest: 422 with `phone` and `email` messages, stock of d09 still 30, no order; Chrome: direct API order 422 with both messages, stock of d06 unchanged |

### Regression of the mandatory success criteria
| SC | Status | Evidence after CR-01 |
|---|---|---|
| 1 | PASS | E2E storefront test 1 (10 devices with photo, price, grade, battery); user's dev server serves 10 products and photos |
| 2 | PASS | E2E search and filters test unchanged and passing; filters also checked together with sorting |
| 3 | PASS | E2E purchase test (now with the invalid phone and email attempt first) and admin orders test |
| 4 | PASS | pytest shipping and stock tests unchanged and passing; stock limits in the cart, also for restored carts |
| 5 | PASS | E2E admin add and edit tests unchanged and passing |
| 6 | PASS (carried over) | pytest restart and reset tests pass; no persistence or seed code changed. The restart and `npm run seed` run with the real commands was not repeated after CR-01 |
| 7 | PASS | `npm test` exit 0; every E2E UI test fails on console errors and all passed |
| 8 | PASS | The only visual addition is one select styled like the other filters; photo boxes still 275 x 206 px; no new colors or fonts |

### Remaining issues
None found. Not covered: two browser tabs changing the same cart at once (each tab saves its own copy; not required).

## Change Request CR-02 Verification (Extras E2, 2026-12-05T08:26:23Z)

Scope: E2.1, E2.2, E2.3 (approved 2026-12-05T08:05:05Z). Code: working tree on top of `54f5648` (CR-01 and the earlier fixes are also still uncommitted).

### Test run
`npm test` exit 0 in 25 s: Vitest 64 passed, pytest 125 passed, Playwright 20 passed in installed Chrome, with the user's `npm run dev` running. `backend/data/shop.db` checksum unchanged. The concurrency-related pytest tests passed in 8 repeated runs.

### Acceptance criteria
| ID | Status | Evidence |
|---|---|---|
| AC-E2.1-1 | PASS | pytest: New to Shipping to Completed saved; `next_statuses` follow P-STATUS; status still Shipping after a new app on the same file. Chrome: Mark as shipping updates the badge; Cancelled still shown after reload |
| AC-E2.1-2 | PASS | pytest: New to Completed, New to New, Shipping to New, Completed to Cancelled or Shipping, Cancelled to New or Shipping all 409 with status and stock unchanged; "Lost" 422; unknown order 404. Vitest and Chrome: only allowed buttons shown |
| AC-E2.2-1 | PASS | pytest: stock 27, 6, 0 back to 30, 8, 2 for a Shipping order; New order 6 back to 8. Chrome: Pixel 6 stock back to its value before the order, also on the product page |
| AC-E2.2-2 | PASS | pytest: second cancellation 409 "This order is already Cancelled."; stale-status cancellation 409 with no restore; 6 simultaneous requests give one 200 and five 409 with stock 8. Chrome: repeated API cancellation 409, stock unchanged |
| AC-E2.2-3 | PASS | pytest: with one product row missing, cancellation 409, status still New, the other line's stock unchanged (29) |
| AC-E2.2-4 | PASS | pytest: after a price change from 190.000 to 250.000 ₫, the cancelled order keeps its lines and 380.000 + 30.000 = 410.000 ₫ |
| AC-E2.3-1 | PASS | pytest: only the 2 orders for that phone, newest first; result fields exactly code, status, created_at, total, items. Chrome: 2 codes newest first, no customer names on the page |
| AC-E2.3-2 | PASS | pytest: spaced, dotted and hyphenated numbers match; 9 digits 422; unknown number empty. Chrome: field messages for empty and `12345`, empty state for `0944000999` |
| AC-E2.3-3 | PASS | pytest: orders list and stock unchanged after lookups |

### Regression
| Area | Status | Evidence |
|---|---|---|
| SC1-SC5, SC7 | PASS | All earlier E2E and pytest tests pass unchanged (order JSON has one added field, `next_statuses`) |
| SC6 | PASS (carried over) | No persistence or seed code changed; pytest restart and reset tests pass; the status also survives a restart (new test) |
| SC8 | PASS | New styles use the brand tokens: secondary buttons, Raspberry tint for Cancel order, Raspberry for the confirm button; checked visually only through the test runs, no new screenshot |
| CR-01 (E1) | PASS | Sorting, cart persistence and phone and email tests all pass |

### Remaining issues
- **Policy confirmation needed**: P-STATUS is the proposed safe default (cancellation final, no New to Completed). The owner should confirm it or name the changes.
- **Console on a wrong order URL** (not caused by E2): `/orders/TO-999999` logs 2 "Failed to load resource: 404" lines, one per request (React Query retries once). The same happens on `/products/<unknown id>`. A browser logs every 4xx response; not retrying 4xx answers would leave one line. Not changed without approval.

## Change Request CR-03 Verification (Extras E3.1, 2026-12-05T08:36:37Z)

Scope: E3.1 (approved by the user's message). E3.2 is a proposed design only, so it is not verified. Code: working tree on top of `22f31ab`.

### Test run
`npm test` exit 0 in 24 s: Vitest 67 passed, pytest 133 passed, Playwright 21 passed in installed Chrome, with the user's `npm run dev` running. `backend/data/shop.db` checksum unchanged.

### Acceptance criteria
| ID | Status | Evidence |
|---|---|---|
| AC-E3.1-1 | PASS | pytest: totals 220.000 (with 30.000 shipping) and 4.900.000 give revenue 5.120.000; New, Shipping and Completed orders all counted in revenue |
| AC-E3.1-2 | PASS | pytest: 2 chargers = 410.000; after the charger price is set to 990.000, revenue is still 410.000 |
| AC-E3.1-3 | PASS | pytest: 4 orders, 1 cancelled: revenue is the other 3 totals, count 4; only a cancelled order gives revenue 0, count 1 |
| AC-E3.1-4 | PASS | pytest: seed list d03 (0), d08 (0), d06 (2), d04 (3); d01 (4) left out; d01 joins at 3 after an order and leaves after the cancellation; an edit to 0 joins, ordered by stock then id |
| AC-E3.1-5 | PASS | pytest: zero revenue and count with no orders; empty list after raising stock. Vitest: `0 ₫`, `0`, "No orders yet.", "No devices are running low."; error state with Try again |
| AC-E3.1-6 | PASS | Chrome E2E: after an API order, the Overview link shows revenue + total, count + 1 and the device at 3; after "Cancel order" and "Yes, cancel" in admin orders, revenue goes back, count stays + 1, the device leaves running low; no console errors |

### Regression
| Area | Status | Evidence |
|---|---|---|
| SC1-SC7 | PASS | All earlier pytest, Vitest and E2E tests pass unchanged |
| SC8 | PASS | Screenshots at 1280 px: brand tokens, panels and the existing "Sold out" style. At 390 px the cards stack and the content fits |
| CR-01, CR-02 | PASS | Their tests all pass; the order and status code did not change (only the cache key list) |

### Remaining issues
- **E3.2 waiting for design review** (`requirements.md` section 11, FR-E8).
- **Header width on phones** (not caused by E3): at 390 px the header makes every page 541 px wide. Not changed without approval.
- **Order count includes Cancelled**: this follows the message's default ("all statuses unless the organizer says otherwise"). Change it if the organizer asks.

## Change Request CR-04 Verification (Extra E4 Product Comparison, 2026-12-05T09:00:04Z)

Scope: E4 Product Comparison (approved by the user's message). Code: working tree on top of `3c090fd`.

### Test run
`npm test` exit 0 in 26 s: Vitest 86 passed, pytest 133 passed, Playwright 21 passed in installed Chrome, with the user's `npm run dev` running. `backend/data/shop.db` checksum unchanged.

### Manual check in Chrome (user's dev server, macOS Chrome through the Claude extension)
Start: compare list cleared. Steps and what was seen:
1. Store: every card has "Add to compare" (after the clipping fix). MacBook Air M1 added: card shows "✓ In compare"; bar "Compare 1 of 2: MacBook Air M1 · choose one more device".
2. iPhone 13 Pro added: bar "Compare 2 of 2: MacBook Air M1 and iPhone 13 Pro"; all other cards show disabled "Compare is full".
3. "Compare now": side by side photos, names, Laptop / Phone, 14.900.000 ₫ / 13.500.000 ₫, grade A badges with "Grade A means like new.", battery 92% / 89%, 4 / 3 in stock.
4. "Replace with" on the iPhone set to the USB-C charger: columns d01, d09; charger row "Accessory", 190.000 ₫, "No battery (accessory)" with 0 meters (laptop has 1); replace list offered d02-d08 and d10, not d01 or d09; storage `["d01","d09"]`.
5. "Remove" on the MacBook: one column plus "Add one more device to compare side by side." with a "Second device" picker. Picked Dell XPS 13: dimmed photo, grade C "Visible wear", battery 78%, "Sold out" in Raspberry.
6. Dell XPS 13 name link opened `/products/d03` (product detail, Sold out).
7. Storage set to `["d09","d77"]` (an id the store does not list, as a deleted product would be), then `/compare`: notice "A device you picked is no longer in the store, so it was taken out of the comparison." shown once; storage became `["d09"]`.
8. Removing the last device: "Pick two devices to see them side by side."; storage `[]`.
9. Reload of `/` and `/compare` with two devices picked: no console errors.
10. Headless Chrome at 390 px: the compare panel fits (342 of 342 px) after the narrow-screen fix.
The test selection was cleared from the browser afterwards. No order, product or stock was changed.

### Acceptance criteria
| ID | Status | Evidence |
|---|---|---|
| AC-E4-1 | PASS | Vitest reducer: duplicate and third id refused; ProductCard: toggle, "Compare is full" disabled. Chrome steps 1-2 |
| AC-E4-2 | PASS | Vitest: names, categories, VND prices, grade meaning, stock, photo URLs; API values used after a price and stock change. Chrome steps 3-5 |
| AC-E4-3 | PASS | Vitest: accessory cell "No battery (accessory)", no meter, no "%". Chrome step 4 |
| AC-E4-4 | PASS | Vitest: remove, replace in place, replace options exclude picked ids, detail links. Chrome steps 4-6 |
| AC-E4-5 | PASS | Vitest: one-device slot with picker; empty state with picker and store link. Chrome steps 5, 8 |
| AC-E4-6 | PASS | Vitest: unknown id removed with notice; "No photo" and "Not recorded". Chrome step 7 |
| AC-E4-7 | PASS | No backend, checkout, cart or stock file changed (`git status`); all earlier pytest and E2E tests pass |

### Regression
| Area | Status | Evidence |
|---|---|---|
| SC1-SC7 | PASS | All earlier pytest, Vitest and E2E tests pass; storefront E2E still clicks cards through `product-card-link` |
| SC8 | PASS | Brand tokens only: Sea Green for picked, secondary buttons, Raspberry for Sold out; checked in Chrome at desktop and in headless Chrome at 390 px |
| CR-01 to CR-03 | PASS | Their tests all pass |

### Remaining issues
- **No E2E test for comparison**: covered by Vitest and the manual Chrome check, as the message asked. A Playwright spec can be added if wanted.
- **Header width on phones** (from before E4): the page is still 535-541 px wide at 390 px because of the header.
- **E3.2 not built**: commit `3c090fd` is titled "Extra: admin overview and product deletion", but it holds only E3.1; there is no delete endpoint. The comparison already handles products that leave the store.

## Final Regression (PROMPT 11-R, 2026-12-05T09:09:26Z)

Scope: final state at commit `848dced` (clean working tree). No new features; no code changed during this check.

### Method
- `npm test` in the repository (user's dev server left running on 8000/5173; the test run starts its own backend on 8001 and frontend on 5174 with `backend/data/e2e.db`, `reuseExistingServer: false`).
- A fresh `git clone` of `848dced` in the session scratchpad: `npm install`, `npm test` (nothing pre-started), `npm run build --workspace frontend`.
- The clone started on spare ports (backend 8002 with a new `final-check.db`, frontend 5175 with `API_TARGET`) because the user's dev server holds 8000/5173. The real purchase flow ran in the user's macOS Chrome against this copy with fictional customer data; then restart and a deliberate `npm run seed` on that throw-away database only. The clone, its servers and the browser test data were removed afterwards.
- The user's `backend/data/shop.db` checksum `956518fb9cdef4ec` was the same before and after; it was never reset or written.

### Test runs
| Run | Result |
|---|---|
| `npm test`, repository | Exit 0 in 29 s: Vitest 86 passed (14 files), pytest 133 passed, Playwright 21 passed in Chrome |
| `npm install`, fresh clone | Exit 0, 0 vulnerabilities |
| `npm test`, fresh clone | Exit 0 in 29 s: Vitest 86, pytest 133, Playwright 21 |
| `npm run build --workspace frontend`, fresh clone | Exit 0 (`tsc --noEmit` and Vite build) |
| `git diff b743bbe -- docs/ seed/` | Empty |

### Mandatory success criteria
| SC | Status | Evidence |
|---|---|---|
| 1 | PASS | Fresh clone installs; the app starts on a new database that seeds itself: 10 products equal to `seed/seed-products.json` (all fields), photos served (`/images/macbook-air-m1.jpg` 200). E2E storefront test. `npm run dev` itself was last run whole in the first Build and Verify; here the same two servers were started on spare ports, and the user's own `npm run dev` is running this code |
| 2 | PASS | E2E storefront search, filter and sort tests; Vitest `catalog.test.ts` |
| 3 | PASS | Chrome: 2 × Sạc USB-C 20 W, cart 380.000 + 30.000 = 410.000 ₫, checkout placed `TO-000001`, cart 0 and stored cart cleared, product page 30 to 28 in stock, admin orders shows `TO-000001` Kiểm Thử Cuối 410.000 ₫ New. E2E checkout test |
| 4 | PASS | Chrome: shipping 30.000 ₫ below 500.000 ₫. pytest shipping boundaries, sold out and above-stock refusals |
| 5 | PASS | E2E admin add and edit tests (store changes at once); pytest validation |
| 6 | PASS | Isolated copy: after the order and a status change to Shipping, the backend was stopped and started: `TO-000001` Shipping 410.000 ₫ and stock 28 still there. Then `npm run seed` on that database: "10 sample products loaded, all orders deleted"; after a start: 10 products equal to the seed, 0 orders, revenue 0 |
| 7 | PASS | `npm test` exit 0 twice; Chrome console: 0 errors over store, product, cart, checkout (including an invalid phone), confirmation, order lookup, admin orders (status change) and admin overview; E2E tests fail on console errors |
| 8 | PASS | No style change since the CR-04 check; brand tokens; screenshots in this session at desktop and 390 px. Brand fit stays partly a visual judgement |

### Extras against their acceptance criteria
| Extra | Status | Evidence |
|---|---|---|
| E1.1 Sorting, E1.2 Cart kept, E1.3 Phone and email | PASS (11 of 11 AC) | Their pytest, Vitest and E2E tests pass. Chrome: cart kept across a full page load; 9-digit phone refused with "Enter a 10-digit phone number starting with 0" and no order or stock change |
| E2.1 Status, E2.2 Stock back, E2.3 Lookup | PASS (9 of 9 AC) | Their tests pass. Chrome: New to Shipping in admin; lookup with "091 234 5678" found `TO-000001`. Policy P-STATUS still waits for the owner's confirmation |
| E3.1 Admin overview | PASS (6 of 6 AC) | Their tests pass. Chrome: 410.000 ₫ revenue, 1 order, running low d03, d08, d06, d04 |
| E3.2 Delete product | NOT DONE (deferred) | Soft-delete design FR-E8 only; no code. Commit `3c090fd` is titled "admin overview and product deletion" but contains E3.1 only |
| E4 Product comparison | PASS (7 of 7 AC) | Its 19 Vitest tests pass; manual Chrome check in the CR-04 section |

### Fixes
None needed: no failing test and no blocking regression.

### Remaining issues (not blocking)
- E3.2 not built (deferred).
- P-STATUS (order status policy) not yet confirmed by the owner.
- At 390 px the shared header makes pages about 540 px wide (existing since the mandatory build).
- Git-ignored helpers in `backend/data/` (`probe.py`, `console-probe.mjs`, `walkthrough.mjs`, `assets-check.mjs`, `photo-boxes.mjs`, `shots/`) are still there; they are not committed.
- `SUBMISSION.md` not written yet (PROMPT 12).

