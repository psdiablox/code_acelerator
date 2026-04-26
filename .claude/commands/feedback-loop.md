Run the full feedback loop: deploy → test → analyze logs → analyze traces → fix → repeat until clean.

## Arguments
$ARGUMENTS — optional: service to focus on (e.g. "backend"). If empty, run full stack.

## This is the master loop. Run it after every significant change.

## Steps

1. **Deploy** changed services:
   ```bash
   docker compose build $ARGUMENTS && docker compose up -d $ARGUMENTS
   docker compose ps
   ```
   Wait until all services are healthy (max 90s).

2. **Run unit + integration tests**:
   Follow `/run-tests` instructions for $ARGUMENTS.
   Stop and fix if any tests fail before continuing.

3. **Run Playwright E2E tests**:
   ```bash
   docker compose --profile testing run --rm playwright
   ```
   Fix any failures before continuing.

4. **Analyze logs** (last 15 minutes):
   ```bash
   curl -s "http://localhost:9428/select/logsql/query?query=level%3Aerror+_time%3A15m&limit=50"
   ```
   Fix any new errors found.

5. **Analyze metrics**:
   ```bash
   curl -s "http://localhost:8428/api/v1/query?query=rate(traefik_service_requests_total{code=~\"5..\"}[5m])"
   ```
   Flag if error rate > 1%.

6. **Evaluate exit condition**:
   - All tests pass
   - No new errors in logs
   - Error rate < 1%
   - If all good: report SUCCESS and stop
   - If issues remain: fix them and restart from step 1
   - Max 3 iterations before escalating to user

7. **Log completion** to `shared/decisions.log`:
   ```
   [DATE] [orchestrator] Feedback loop completed — N iterations, all tests green, no errors
   ```
