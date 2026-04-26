Run unit and integration tests for the specified service or all services.

## Arguments
$ARGUMENTS — optional: service path (e.g. "backend", "frontend"). If empty, run all.

## Steps

1. **Detect test runner** for the target service:
   - Node.js: check for `vitest`, `jest`, `mocha` in package.json
   - Python: check for `pytest`, `unittest`
   - Go: `go test ./...`
   - Other: check README or package.json scripts

2. **Run tests**:
   ```bash
   # Example for Node.js with vitest
   cd $ARGUMENTS && npm run test -- --reporter=verbose
   
   # Example for Python
   cd $ARGUMENTS && python -m pytest -v
   ```

3. **Collect results**:
   - Total passed / failed / skipped
   - Coverage report if available
   - List of failing tests with error messages

4. **For each failing test**:
   - Identify the root cause
   - Fix the code or the test (prefer fixing code)
   - Re-run that specific test to verify

5. **Report** summary: pass/fail counts, coverage %, any unfixable failures.

6. **If all tests pass**: proceed to `/run-playwright` for E2E validation.
