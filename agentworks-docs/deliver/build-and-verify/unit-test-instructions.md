# Unit Test Execution

## Run Unit Tests

### 1. Execute All Unit Tests
```bash
npm run test:web    # Vitest (frontend/tests), jsdom
npm run test:api    # pytest (backend/tests), every test on its own temporary SQLite file
```
Both also run inside `npm test`.

### 2. Review Test Results
- **Expected**: Vitest 42 tests in 8 files pass; pytest 69 tests pass; 0 failures
- **Shipping and stock tests** (required by `docs/TECH_STACK.md`): `backend/tests/test_rules.py` (shipping at 1, 190.000, 499.999, 500.000, 500.001, 600.000, 14.900.000 ₫; sold out, above stock, equal to stock; merged lines) and `backend/tests/test_orders.py` (stock lowered on order, refused orders change nothing, rollback when stock changes during checkout)
- **Other backend tests**: `test_seed.py` (seed values unchanged, no orders, restart keeps data, reset, photos), `test_products.py` (add and edit validation)
- **Frontend tests**: money format, search and filters on the seed file, cart reducer and unit count, product card, checkout required fields, quantity picker limits, product form rules
- **Coverage**: not measured (no coverage tool in the fixed stack); every business rule in `business-rules.md` has at least one test
- **Report location**: terminal output

### 3. Fix Failing Tests
1. Read the failing test name and the assertion in the terminal output
2. Run only that suite again: `npm run test:web` or `uv run pytest backend/tests/<file>.py -k <name>`
3. Fix the code (or the test if the test is wrong) and rerun until all pass
