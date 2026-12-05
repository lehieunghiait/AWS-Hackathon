# Execution Plan

Project: Take Ownership web shop. Detail level: Lean. Units of work: one (`take-ownership-shop`). Time box: 90 minutes.

Inputs: `agentworks-docs/define/requirements/requirements.md`, `agentworks-docs/define/requirements/requirement-verification-questions.md`, `docs/`, `seed/`, `.kiro/steering/`.

## Detailed Analysis Summary

### Change Impact Assessment
- **User-facing changes**: Yes. A new store (home, product, cart, checkout, confirmation) and a new admin area (products, orders).
- **Structural changes**: Yes. New `frontend/`, `backend/` and `e2e/` in the layout fixed by `.kiro/steering/structure.md`, plus root `package.json`, `pyproject.toml` and `uv.lock`.
- **Data model changes**: Yes. A new SQLite schema with products, orders and order lines, seeded from `seed/seed-products.json`.
- **API changes**: Yes. A new JSON API for products, product images, orders and admin product edits.
- **NFR impact**: Low. Local only, brand rules, no console errors, a test database separate from the app data. Security addon disabled.

### Risk Assessment
- **Risk Level**: Medium. The risk comes from the time box: a full stack and three test tools in one run.
- **Rollback Complexity**: Easy. Greenfield, with a git checkpoint after each milestone.
- **Testing Complexity**: Moderate. Vitest, pytest and a Playwright E2E that starts the app itself on its own ports and database.

### Main Risks and Mitigations
| Risk | Mitigation |
|---|---|
| Running out of time | Mandatory features first in the order SC1, SC3, SC4, SC5; Extras out of scope; one design stage only |
| `npm test` needing a running app | Playwright `webServer` starts its own backend and frontend on separate ports (8001, 5174) with a separate SQLite file |
| Overselling stock | Order creation runs in one database transaction; stock is checked and lowered inside it; any failure rolls back |
| Brand drift | Colors, fonts and surfaces defined once as CSS variables taken from `docs/BRAND.md` |

## Workflow Visualization

```mermaid
flowchart TD
    Start(["User Request"])

    subgraph DEFINE["DEFINE PHASE"]
        WS["Workspace Scan<br/><b>COMPLETED</b>"]
        CA["Codebase Analysis<br/><b>SKIP</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>SKIP</b>"]
        DP["Delivery Planning<br/><b>IN PROGRESS</b>"]
        SolDesign["Solution Design<br/><b>SKIP</b>"]
        WorkBrk["Work Breakdown<br/><b>SKIP</b>"]
    end

    subgraph DELIVER["DELIVER PHASE"]
        FD["Functional Design<br/><b>EXECUTE</b>"]
        NFRQ["Non-Functional Requirements<br/><b>SKIP</b>"]
        NFRDS["Non-Functional Requirements Design<br/><b>SKIP</b>"]
        INFRA["Infrastructure Design<br/><b>SKIP</b>"]
        IMPL["Implementation<br/>(Planning + Generation)<br/><b>EXECUTE</b>"]
        BV["Build and Verify<br/><b>EXECUTE</b>"]
    end

    subgraph OPERATE["OPERATE PHASE"]
        OPR["Operate<br/><b>PLACEHOLDER</b>"]
    end

    Start --> WS
    WS -.-> CA
    WS --> RA
    RA -.-> US
    RA --> DP
    DP -.-> SolDesign
    DP -.-> WorkBrk
    DP --> FD
    FD -.-> NFRQ
    NFRQ -.-> NFRDS
    NFRDS -.-> INFRA
    FD --> IMPL
    IMPL --> BV
    BV -.-> OPR
    BV --> End(["Complete"])

    style WS fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style DP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style IMPL fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BV fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style CA fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style US fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style SolDesign fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style WorkBrk fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style NFRQ fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style NFRDS fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style INFRA fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style OPR fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style DEFINE fill:#BBDEFB,stroke:#1565C0,stroke-width:3px,color:#000
    style DELIVER fill:#C8E6C9,stroke:#2E7D32,stroke-width:3px,color:#000
    style OPERATE fill:#FFF59D,stroke:#F57F17,stroke-width:3px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

### Text Alternative
```
Phase 1: DEFINE
- Workspace Scan (COMPLETED)
- Codebase Analysis (SKIP - greenfield)
- Requirements Analysis (COMPLETED)
- User Stories (SKIP)
- Delivery Planning (IN PROGRESS)
- Solution Design (SKIP)
- Work Breakdown (SKIP - single unit)

Phase 2: DELIVER (unit: take-ownership-shop)
- Functional Design (EXECUTE)
- Non-Functional Requirements (SKIP)
- Non-Functional Requirements Design (SKIP)
- Infrastructure Design (SKIP)
- Implementation: Planning + Generation, milestones M1-M5 (EXECUTE)
- Build and Verify (EXECUTE)
- Submission checkpoint after Build and Verify (project checkpoint, not an AgentWorks stage)

Phase 3: OPERATE
- Operate (PLACEHOLDER)
```

## Phases to Execute

### DEFINE PHASE
- [x] Workspace Scan (COMPLETED)
- [x] Codebase Analysis (SKIPPED)
  - **Rationale**: Greenfield; no existing code.
- [x] Requirements Analysis (COMPLETED)
- [x] User Stories (SKIPPED)
  - **Rationale**: `requirements.md` already holds numbered features and success criteria for the two user types (customer, owner). Acceptance is measured against SC1-SC8, so stories would repeat them inside a 90-minute box.
- [x] Delivery Planning (COMPLETED, approved 2026-12-05T03:38:47Z)
- [ ] Solution Design - SKIP
  - **Rationale**: The architecture, components and folder layout are fixed by `docs/TECH_STACK.md` and `.kiro/steering/structure.md`, and there is one unit. The open design points (data model, API contract, rules, UI components) are covered by Functional Design.
- [ ] Work Breakdown - SKIP
  - **Rationale**: Single unit of work, as requested.

### DELIVER PHASE
- [x] Functional Design - EXECUTE (Lean) - COMPLETED, approved 2026-12-05T03:43:47Z
  - **Rationale**: A new data model, a new API and business rules (shipping, stock, the order transaction, product validation) need to be pinned down before coding. Artifacts: `business-logic-model.md` (flows and API contract), `business-rules.md`, `domain-entities.md`, `frontend-components.md` in `agentworks-docs/deliver/take-ownership-shop/functional-design/`.
- [ ] Non-Functional Requirements - SKIP
  - **Rationale**: The stack is fixed. The few NFRs (local only, brand, no console errors, test isolation) are already in `requirements.md` section 5. Security addon disabled.
- [ ] Non-Functional Requirements Design - SKIP
  - **Rationale**: The Non-Functional Requirements stage is skipped.
- [ ] Infrastructure Design - SKIP
  - **Rationale**: Runs locally; no deployment and no cloud resources.
- [x] Implementation - EXECUTE (ALWAYS) - COMPLETED 2026-12-05T07:27:00Z (M1-M5, 26 of 26 steps)
  - **Rationale**: Planning the implementation and writing the code is needed. Part 1 plans milestones M1-M5; Part 2 builds them.
- [x] Build and Verify - EXECUTE (ALWAYS) - COMPLETED 2026-12-05T07:27:00Z (8 of 8 success criteria PASS); accepted when the user moved on to the Extras; repeated as the Final Regression 2026-12-05T09:09:26Z
  - **Rationale**: Building, testing and verifying is required: `npm test`, startup, seed reset and SC1-SC8.

### OPERATE PHASE
- [ ] Operate - PLACEHOLDER
  - **Rationale**: Deployment and monitoring workflows still to come.

## Delivery Priority

The user's delivery priority, in order: 1 Project Foundation, 2 Storefront, 3 Product Detail, 4 Shopping Cart, 5 Checkout, 6 Admin Product Management, 7 Admin Order Management, 8 Testing and Verification, 9 Submission. The milestones below follow this order; inside a milestone, the lower number is built first.

## Implementation Milestones (inside the single unit)

These are checkpoints inside one Implementation stage, not separate units. Each ends with a short report (tests actually run, files changed) and a suggested commit, then waits for review. Tests for a rule are written together with the rule.

| Milestone | Priority | Content | Success criteria | Test and exit check | Suggested commit |
|---|---|---|---|---|---|
| M1 Project Foundation | 1 | Root `package.json` (npm workspace, four scripts), `pyproject.toml` and `uv.lock`, FastAPI app, SQLite schema with SQLAlchemy Core, seed loader with auto-seed, photo serving, Vite React TypeScript app with API proxy | SC1 (start), SC6 (seed, persistence) | `npm install`, `npm run seed` and `npm run dev` work; the API returns the 10 products; a new database seeds itself | `Build: project foundation` |
| M2 Storefront and Product Detail | 2, 3 | Storefront first: home grid, search, category and grade filters, grade badge, battery, Sold out, header with cart counter. Then the product page: description, grade meaning, battery bar, stock, quantity picker, add to cart | SC1, SC2, SC8 | Vitest for search and filters and for money formatting | `Build: storefront and product detail` |
| M3 Cart and Checkout | 4, 5 | Cart first: change quantities, remove lines, subtotal, shipping, total. Then checkout: four required fields, order API in one transaction, confirmation page with order code and total | SC3, SC4 | pytest for shipping (499.999 and 500.000 boundary), stock (sold out, above stock, stock lowered, a failed order changes nothing) and the order API | `Build: shopping cart and checkout` |
| M4 Administration | 6, 7 | Admin products first: table, add, edit, validation of grade, battery, price and stock, photo list. Then admin orders: table newest first with code, customer, total, status | SC3 (order in admin), SC5 | pytest for product validation; check that the store shows admin edits | `Build: administration` |
| M5 Testing | 8 | Playwright E2E in Chrome with its own database and ports; `npm test` runs Vitest, pytest and Playwright | SC7 | `npm test` passes | `Test: verify mandatory success criteria` |

## After Implementation

| Checkpoint | Priority | Content | Success criteria | Exit check | Suggested commit |
|---|---|---|---|---|---|
| Build and Verify (AgentWorks stage) | 8 | Run `npm test`; check startup, persistence after restart, then `npm run seed` reset, browser console and brand; report each criterion as PASS, FAIL or NOT VERIFIED with evidence; write the build-and-verify documents | SC1-SC8 | Evidence recorded for every criterion | `Test: ...` for any fixes |
| Submission (final checkpoint) | 9 | `SUBMISSION.md` with the app URL, Extras done, unfinished work, extra setup steps, team member names and the paths of the AgentWorks documents; confirm `docs/` and `seed/` are unchanged since `b743bbe`; final update of `state.md` and `audit.md` | Documentation and Git rules in `README.vi.md` | `git diff b743bbe -- docs/ seed/` is empty; push succeeds | `Deploy: submission`, then push |

## Extras Rule

Extras ("Extras, if there's time") are not part of this plan. They are considered only after Build and Verify shows the mandatory part passing and enough time is left for their tests and the Submission checkpoint, and only through a scope change that the user approves first and that is recorded here and in `audit.md`.

## Commit Checkpoints

`README.vi.md` requires at least 5 commits inside the exam window, spread over at least 45 minutes, without squashing. Planned commits (run by the user after each gate): `Define: requirements and plan` (after this plan), `Define: design` (after Functional Design), `Build: ...` after M1-M4, `Test: ...` after M5 and Build and Verify, and `Deploy: submission` with `SUBMISSION.md`.

## Estimated Timeline
- **Total Stages**: 13; 6 executed (Workspace Scan, Requirements Analysis, Delivery Planning, Functional Design, Implementation, Build and Verify) and 7 skipped, followed by the Submission checkpoint.
- **Estimated Duration** (from 10:29 local time): Functional Design about 5 min, Implementation plan about 3 min, M1 8-10 min, M2 8-10 min, M3 10-12 min, M4 8-10 min, M5 and Build and Verify 8-10 min, Submission 4-5 min. Total 54-65 min, ending about 11:23-11:34.
- **If the exam ends at 11:25**: dropping Functional Design saves about 5 minutes; the data model and API contract would then move into the implementation plan.

## Success Criteria
- **Primary Goal**: All 8 success criteria in `docs/requirements.md` pass, with evidence from tests and a manual run.
- **Key Deliverables**: `frontend/`, `backend/`, `e2e/`, `package.json`, `package-lock.json`, `pyproject.toml`, `uv.lock`, `agentworks-docs/` (requirements, execution plan, design, implementation plan, build-and-verify, state, audit), `SUBMISSION.md`.
- **Quality Gates**: the stack is exactly `docs/TECH_STACK.md` (React, TypeScript and Vite in `frontend/`; Python 3.12, uv and FastAPI in `backend/`; one SQLite file through SQLAlchemy Core, no raw SQL; Vitest, pytest, Playwright); `npm test` passes (Vitest, pytest with shipping and stock tests, Playwright E2E in Chrome); no browser console errors; `docs/` and `seed/` unchanged since setup commit `b743bbe`; brand check against `docs/BRAND.md`.

## Change Request CR-01 - Extras group E1 (approved 2026-12-05T07:47:34Z; implemented and verified 2026-12-05T07:59:33Z; committed in `22f31ab`)

**Why now**: the user asked to extend scope only if the mandatory part is stable. Evidence: Build and Verify on 2026-12-05T07:27:00Z, 8 of 8 success criteria PASS, `npm test` exit 0 (Vitest 42, pytest 69, Playwright 12), app data isolated (`agentworks-docs/deliver/build-and-verify/build-and-verify-summary.md`).

**Workflow**: an AgentWorks mid-flow change on the open workflow (Build and Verify is done but its gate is still open; Operate is a placeholder). Same single unit `take-ownership-shop`. The existing artifacts are extended, not restarted: `requirements.md` section 9, this section, Milestone 06 in `deliver/plans/take-ownership-shop-implementation-plan.md`.

### Stage decisions for CR-01
| Stage | Decision | Rationale |
|---|---|---|
| Requirements Analysis (update) | EXECUTE, done as this proposal | New behaviour needs acceptance criteria: `requirements.md` section 9 |
| User Stories, Solution Design, Work Breakdown, Non-Functional Requirements, Non-Functional Requirements Design, Infrastructure Design | SKIP | Same reasons as the original plan; no new component, unit, data table or infrastructure |
| Functional Design (update) | EXECUTE as Step 27 of Milestone 06 | Adds BR-11 to BR-14 to `business-rules.md` and the sort select, stored cart and form rules to `frontend-components.md`. The rules are fixed by the acceptance criteria approved with this plan, so no separate gate |
| Implementation | EXECUTE: Milestone 06, Steps 27-34 | Same unit, same architecture |
| Build and Verify | EXECUTE again after Milestone 06 | Regression of SC1-SC8 plus the E1 acceptance criteria; the summary is updated, not replaced |

### Selected and deferred extras
| ID | Extra (`docs/requirements.md`) | CR-01 | Depends on | Notes |
|---|---|---|---|---|
| E1.1 | Sort products by price or by battery | Selected | Existing product list and filters | Browser only |
| E1.2 | The cart survives a browser refresh | Selected | Existing cart reducer and cart quote API | Product ids and quantities in localStorage; prices from the backend |
| E1.3 | Invalid phone or email refused at checkout | Selected | Existing `clean_customer` and checkout form | Same rule in browser and backend |
| E2.1 | Change an order's status in admin | Deferred | Admin orders | Needs a transition policy |
| E2.2 | Cancelled order puts items back in stock | Deferred | E2.1 | One transaction; never restore twice |
| E2.3 | Order lookup by phone number | Deferred | Orders API; better with E1.3 | Must not list other customers' orders |
| E3.1 | Admin overview: revenue, order count, low stock | Deferred | Orders and products; revenue rule uses E2.1 statuses | Revenue excludes cancelled orders, includes shipping |
| E3.2 | Delete a product with confirmation | Deferred | Needs a design that keeps order history (order lines reference products) | Interacts with E1.2 stored carts and E2.2 |
| E4 | One feature of our own, described in `SUBMISSION.md` | Done through CR-04 | None | Product comparison |

### Preconditions and checkpoint
- **P1**: commit the verified mandatory state before any E1 code (the Build and Verify fixes and documents are uncommitted), for example `Test: final regression fixes`, so there is a stable point to return to. (Not met when CR-01 started: the user asked to implement before committing; the E1 edits avoided the three files of those fixes.)
- **P2**: the user approves all of E1 or names the items to keep.
- **Checkpoint**: after Step 34, `npm test` exit 0, Build and Verify re-run with every SC and every approved E1 criterion reported as PASS, FAIL or NOT VERIFIED, then the commit `Extra: sorting cart persistence and checkout validation` (or a narrower name for a subset).
- **Stop rule**: if a mandatory flow breaks and the fix is not quick, revert the E1 changes with git to the P1 commit and report the extra as not done.
- **Estimate**: E1.1 about 5 min, E1.2 about 10 min, E1.3 about 8 min, tests, regression and documents about 10 min; about 35 min in total.
- **Time note**: the system clock shows 14:37 +0700; commits after the organizers' end time may not count.

## Change Request CR-02 - Extras group E2 (approved 2026-12-05T08:05:05Z; implemented and verified 2026-12-05T08:26:23Z; committed in `22f31ab`)

**Approval**: the user's message named E2.1, E2.2 and E2.3 with their rules and asked to implement them; it was recorded as the approval (`audit.md`). The status transition policy is the proposed safe default and is flagged for confirmation (`requirements.md` section 10, P-STATUS).

### Stage decisions for CR-02
| Stage | Decision | Rationale |
|---|---|---|
| Requirements Analysis (update) | EXECUTE | `requirements.md` section 10: FR-E4 to FR-E6, acceptance criteria, BR-15 to BR-17 |
| User Stories, Solution Design, Work Breakdown, NFR, NFR Design, Infrastructure Design | SKIP | No new unit, component boundary or infrastructure; one new API route group in the existing orders router |
| Functional Design (update) | EXECUTE as Step 35 | Status policy, cancellation transaction and lookup rules in `business-rules.md`; API and flow in `business-logic-model.md`; UI in `frontend-components.md` |
| Implementation | EXECUTE: Milestone 07, Steps 35-41 | Same unit; no table change (the `orders.status` column already exists) |
| Build and Verify | EXECUTE for CR-02 (Step 41) | Regression of SC1-SC8, CR-01 and the CR-02 criteria |

### Selected and deferred extras
| ID | CR-02 | Depends on | Notes |
|---|---|---|---|
| E2.1 | Selected, done | Admin orders | Policy P-STATUS flagged |
| E2.2 | Selected, done (together with E2.1) | E2.1 | One transaction, guarded status update |
| E2.3 | Selected, done | Orders API; uses the E1.3 phone rule | Minimal fields, read only |
| E3.1 | Deferred | Orders, products; revenue excludes Cancelled orders (now possible with E2.1) | |
| E3.2 | Deferred | Needs a soft delete so cancellation can still restore stock and order history stays | |
| E4 | Deferred | None | |

### Checkpoint
`npm test` exit 0 with the new tests; Build and Verify section for CR-02; suggested commit `Extra: order status cancellation and lookup`. Stop rule as in CR-01.

## Change Request CR-03 - Extras group E3 (E3.1 approved and done 2026-12-05T08:36:37Z, committed in `3c090fd`; E3.2 design proposed, not built, deferred)

**Approval**: the user's message defines E3.1 and E3.2, puts E3.1 first, and allows E3.2 only after its data integrity approach is approved ("document this design and review it before coding"). E3.1 is recorded as approved. E3.2 stops at the design in `requirements.md` section 11, FR-E8.

### Stage decisions for CR-03
| Stage | Decision | Rationale |
|---|---|---|
| Requirements Analysis (update) | EXECUTE | `requirements.md` section 11: FR-E7, FR-E8 (proposed), AC-E3.1-1 to AC-E3.1-6, BR-18, BR-19 |
| User Stories, Solution Design, Work Breakdown, NFR, NFR Design, Infrastructure Design | SKIP | No new unit or infrastructure. One new read-only router (`routes/admin.py`) |
| Functional Design (update) | EXECUTE as Step 42 | Overview rules, contract and page; the E3.2 design is recorded but not built |
| Implementation | EXECUTE: Milestone 08, Steps 42-46 (E3.1). E3.2 Steps 47-51 are planned and unchecked, waiting for design approval | E3.1 needs no table change. E3.2 adds one column |
| Build and Verify | EXECUTE for E3.1 (Step 46) | Regression of SC1-SC8, CR-01, CR-02 and AC-E3.1 |

### Selected and deferred extras
| ID | CR-03 | Depends on | Notes |
|---|---|---|---|
| E3.1 | Selected, done | Orders, products, E2.1 statuses | Read only; no schema change |
| E3.2 | Design proposed, not built, deferred | Soft delete column; must keep E2.2 restoration, E1.2 stored carts and order history working | FR-E8 not approved before submission |
| E4 | Deferred | None | |

### Checkpoint
`npm test` exit 0 with the new tests; Build and Verify section for CR-03; suggested commit `Extra: admin overview`. E3.2 only after its design is approved, then its own commit.

## Change Request CR-04 - Extra E4, Product Comparison (approved and done 2026-12-05T09:00:04Z; committed in `848dced`)

**Approval**: the user's message names Product Comparison as the approved E4 feature and lists its rules. Frontend only, using the existing `GET /api/products`.

### Stage decisions for CR-04
| Stage | Decision | Rationale |
|---|---|---|
| Requirements Analysis (update) | EXECUTE | `requirements.md` section 12: FR-E9, AC-E4-1 to AC-E4-7, BR-20 |
| User Stories, Solution Design, Work Breakdown, NFR, NFR Design, Infrastructure Design | SKIP | One page and one small context in the existing frontend; no API change |
| Functional Design (update) | EXECUTE as Step 52 | Comparison rules, page and components |
| Implementation | EXECUTE: Milestone 09, Steps 52-56 | Steps 47-51 stay reserved for E3.2 |
| Build and Verify | EXECUTE for CR-04 (Step 56) | Regression of SC1-SC8, CR-01 to CR-03 and AC-E4 |

### Checkpoint
`npm test` exit 0 with the new tests; manual Chrome check; Build and Verify section for CR-04; suggested commit `Extra: product comparison`. `SUBMISSION.md` describes the feature at the Submission checkpoint.

## Revision History
- 2026-12-05T03:24:30Z: created.
- 2026-12-05T03:29:00Z: reviewed against the user's Delivery Planning prompt. Added the delivery priority order and the success criteria for each milestone, the Submission checkpoint (priority 9), the Extras rule and the stack in the quality gates; refreshed the timeline. Stage decisions unchanged.
- 2026-12-05T07:27:00Z: Implementation and Build and Verify marked complete (Build and Verify gate open).
- 2026-12-05T07:37:58Z: added Change Request CR-01 (Extras E1), proposed and not approved.
- 2026-12-05T07:59:33Z: CR-01 approved, implemented and verified.
- 2026-12-05T08:26:23Z: added Change Request CR-02 (Extras E2), approved by the user's message, implemented and verified.
- 2026-12-05T08:36:37Z: added Change Request CR-03 (Extras E3): E3.1 approved by the user's message, implemented and verified; E3.2 design proposed, waiting for review.
- 2026-12-05T09:00:04Z: added Change Request CR-04 (Extra E4, Product Comparison), approved by the user's message, implemented and verified.
- 2026-12-05T09:09:26Z: Final Regression (PROMPT 11-R) at `848dced`: SC1-SC8 PASS; E1, E2, E3.1, E4 PASS; E3.2 deferred. No code changed. Next: Submission checkpoint.
- 2026-12-05T09:25:00Z: Submission checkpoint: final statuses and commits recorded; E3.2 deferred; `SUBMISSION.md` written.
