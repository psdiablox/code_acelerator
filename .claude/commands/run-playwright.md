Run Playwright E2E tests, capture screenshots, and detect visual/functional regressions.

## Arguments
$ARGUMENTS — optional: test file or tag (e.g. "tests/checkout.spec.ts", "@smoke"). If empty, run all.

## Steps

1. **Run tests** via Docker Compose:
   ```bash
   # Run all tests
   docker compose --profile testing run --rm playwright
   
   # Run specific file
   docker compose --profile testing run --rm playwright npx playwright test $ARGUMENTS
   ```

2. **Collect results** from `playwright/test-results/results.json`:
   - Read with Bash: `cat playwright/test-results/results.json`
   - Count: passed, failed, flaky
   - List failing tests with error messages and screenshots

3. **For each failing test**:
   - Read the test file to understand the intent
   - Read the screenshot (the file path is in results.json)
   - Determine if it's a code bug, a UI regression, or a flaky test
   - Fix the responsible code
   - Do NOT change tests to make them pass unless the test itself is wrong

4. **Visual validation**:
   - Screenshots are saved in `playwright/test-results/`
   - Check for layout shifts, missing elements, broken styles
   - Cross-reference with `shared/design-tokens.json` for visual consistency

5. **After fixes**: re-run tests to confirm they pass

6. **Report**:
   - Pass/fail summary
   - Screenshots of any failures
   - Fixes applied
