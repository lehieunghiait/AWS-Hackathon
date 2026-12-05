# Functional Design Plan - take-ownership-shop

Unit: `take-ownership-shop` (the only unit; Work Breakdown skipped, so the unit is defined by `define/plans/execution-plan.md`). Detail level: Lean.

Inputs: `define/requirements/requirements.md` (FR-1 to FR-13, BR-1 to BR-10, NFR-1 to NFR-5), `docs/TECH_STACK.md`, `docs/BRAND.md`, `.kiro/steering/structure.md`, `.kiro/steering/tech.md`, `seed/seed-products.json`.

## Plan

- [x] Step 1: Analyze the unit context (requirements, stack, folder layout, seed data)
- [x] Step 2: Domain model: Product, Order, OrderLine, enumerations, SQLite tables -> `domain-entities.md`
- [x] Step 3: Business rules: shipping, stock, order creation, validation, seed and reset, error handling -> `business-rules.md`
- [x] Step 4: Business logic model: architecture, configuration, flows (browse, cart, quote, checkout, admin, seed), API contract, error contract -> `business-logic-model.md`
- [x] Step 5: Frontend components: routes, component tree, state, forms, API use, brand tokens, test ids -> `frontend-components.md`
- [x] Step 6: Check consistency with SC1-SC8, `docs/TECH_STACK.md` and `docs/BRAND.md`; check Mermaid syntax and add text alternatives

## Questions

No open questions. Every business choice that `docs/requirements.md` leaves open was settled in Requirements Analysis (Q1-Q6 and the 8 accepted assumptions). The technical decisions below follow from the fixed stack and steering. Each can be changed at the approval gate with REVISE.

| # | Decision | Reason |
|---|---|---|
| D1 | The cart page and checkout get subtotal, shipping, total and stock problems from the backend (`POST /api/cart/quote`) instead of computing them in the browser | `tech.md`: shipping and stock rules live in one place in the backend, which owns prices and stock |
| D2 | Search and filters run in the browser over `GET /api/products` | 10 products; instant results; Unicode-aware case folding for Vietnamese names (SQLite `LIKE` folds ASCII only); easy to unit test with Vitest |
| D3 | Order creation is one database transaction with a conditional stock update (`stock >= quantity`) | No overselling and no partial order when anything fails |
| D4 | Order lines keep the product name and unit price at purchase time | Order history does not change when the owner edits a product later |
| D5 | Auto-seed runs only when the database is new (no `products` table yet) | Matches "a new database loads the seed by itself" without re-seeding a live shop |
| D6 | Tests: pytest uses a fresh SQLite file per test; Playwright starts its own backend (port 8001, `backend/data/e2e.db`, reset first) and frontend (port 5174) | The test database never touches app data; `npm test` needs nothing running |
| D7 | Libraries: `react-router` for routing, `@tanstack/react-query` for API calls, `react-hook-form` for forms, `concurrently` for `npm run dev` | `TECH_STACK.md`: prefer popular libraries for routing, forms and API calls |
| D8 | JSON fields use the seed's snake_case names (`shipping_fee`, `unit_price`) | Same names in the seed, the database and the API; less mapping code |

## Artifacts

- `agentworks-docs/deliver/take-ownership-shop/functional-design/domain-entities.md`
- `agentworks-docs/deliver/take-ownership-shop/functional-design/business-rules.md`
- `agentworks-docs/deliver/take-ownership-shop/functional-design/business-logic-model.md`
- `agentworks-docs/deliver/take-ownership-shop/functional-design/frontend-components.md`
