# Submission: Take Ownership web shop

## Team

- TODO before committing: write every team member's full name here (README rule 1). Commits are by Nghia Le.

## App URL

After `npm install` and `npm run dev`:

- Store: **http://127.0.0.1:5173**
- Admin: http://127.0.0.1:5173/admin (Overview, Products, Orders)
- API: http://127.0.0.1:8000/api (FastAPI docs at http://127.0.0.1:8000/docs)

Use `127.0.0.1` as written: both servers listen on that address only.

Verified: the first Build and Verify ran `npm install` and `npm run dev` in a fresh clone and walked through every page in Chrome. The Final Regression (2026-12-05) installed and ran a fresh clone of commit `848dced`. The same two servers were started on spare ports because a dev server was already running. The first start seeded the 10 sample devices, and a full purchase was made in Chrome.

## Commands

| Command | What it does | Checked |
|---|---|---|
| `npm install` | Installs both sides; `postinstall` runs `uv sync` | Exit 0 in a fresh clone, 0 vulnerabilities |
| `npm run dev` | Backend on port 8000 and frontend on port 5173 | App opened; data kept after a restart |
| `npm run seed` | Resets the database to the 10 sample devices and deletes every order | "10 sample products loaded, all orders deleted"; products equal to `seed/seed-products.json` |
| `npm test` | Vitest, pytest, then Playwright in Chrome; starts its own servers and test database | Exit 0 (below) |

## Test results (2026-12-05, commit `848dced`)

`npm test` exit 0, in the repository and again in a fresh clone (about 29 s each):

- Vitest: 86 passed (14 files)
- pytest: 133 passed
- Playwright (installed Google Chrome): 21 passed

`npm run build --workspace frontend`: exit 0. `git diff b743bbe -- docs/ seed/`: empty, so `docs/` and `seed/` are unchanged.

## Required features

All 8 success criteria in `docs/requirements.md` pass. Evidence for each is in `agentworks-docs/deliver/build-and-verify/build-and-verify-summary.md`, sections "Success Criteria" and "Final Regression".

## Extras built

| ID | Extra | Commit | Evidence |
|---|---|---|---|
| E1.1 | Sort by price and by battery | `22f31ab` | Vitest sort tests; E2E sorting combined with search and filters. Accessories (no battery) always sort last |
| E1.2 | Cart kept after a refresh | `22f31ab` | E2E: cart and header count survive a reload; prices come from the backend; a damaged stored cart loads as empty; checked again in Chrome |
| E1.3 | Phone and email format check | `22f31ab` | Same rule in the browser and the API (10 digits starting with 0; `name@domain.tld`); E2E API order with a bad phone gets 422; Chrome refused a 9-digit phone with no order made |
| E2.1 | Order status in admin | `22f31ab` | pytest for every allowed and refused move. Policy: New to Shipping or Cancelled; Shipping to Completed or Cancelled; Completed and Cancelled are final |
| E2.2 | Stock back on cancellation | `22f31ab` | pytest: one transaction, restored exactly once, including 6 simultaneous cancellations; E2E: stock back once after cancelling in admin |
| E2.3 | Order lookup by phone | `22f31ab` | pytest and E2E: only that phone's orders, newest first, no customer details; Chrome found the order with spaces in the number |
| E3.1 | Admin overview | `3c090fd` | pytest: revenue = stored totals of orders not cancelled, shipping included; order count of all statuses; stock 3 or less, sold out included. E2E: the page follows an order and a cancellation |
| E4 | Product comparison (own feature, below) | `848dced` | 19 Vitest tests; step-by-step manual check in Chrome |

### Own feature (E4): Product comparison

Refurbished devices differ in price, condition and battery, so the store lets a customer put two side by side.

How to use it:
1. In the store, press **Add to compare** on any two devices. The button turns into **✓ In compare**, and a bar above the grid names your picks. When two are picked, the other cards show **Compare is full**.
2. Press **Compare now** (or open `/compare`). The two devices appear side by side: photo, name, category, price in VND, condition grade and what it means, battery health, and stock or Sold out. Accessories show "No battery (accessory)" and never a battery value.
3. Under each device: **View details** opens its product page, **Remove** takes it out, and **Replace with** swaps it for another device. Devices already picked are never offered.

Values always come from the current product data. A device that is no longer in the store is removed from the comparison with a notice. The two picks are kept across a refresh.

## Not finished

- **E3.2 Delete product: not built.** A soft-delete design is written (`agentworks-docs/define/requirements/requirements.md`, section 11, FR-E8), but there is no delete code. The commit title of `3c090fd` mentions "product deletion", but that commit contains the admin overview only.

## Known issues

- The order status policy (E2.1) is a safe default that the owner has not confirmed yet: no New straight to Completed, and a cancelled order cannot be reopened.
- On narrow phone screens (about 390 px) the header does not wrap, so pages scroll sideways a little. The page content itself fits.
- Opening a link to an order or product that does not exist logs browser "404" lines in the console; the page shows a clear "not found" message.
- Fonts load from Google Fonts. Without internet the app uses system fonts and still works.

## Extra setup

None beyond `SETUP.md` and `docs/TECH_STACK.md`: Node.js 22.12 or later, uv (Python), and Google Chrome for the Playwright test. `npm test` needs nothing else running.

## AgentWorks documents

- `agentworks-docs/requirements.md` and `agentworks-docs/execution-plan.md`: index files that link to the full documents below
- `agentworks-docs/define/requirements/requirements.md` (section 0: final status)
- `agentworks-docs/define/plans/execution-plan.md`
- `agentworks-docs/audit.md`
- `agentworks-docs/state.md`
- `agentworks-docs/deliver/build-and-verify/build-and-verify-summary.md`
- `agentworks-docs/deliver/plans/take-ownership-shop-implementation-plan.md`
