Rebuild and redeploy changed services, then verify they are healthy.

## Arguments
$ARGUMENTS — optional: specific service name to rebuild (e.g. "backend"). If empty, redeploy all.

## Steps

1. **Determine scope**:
   - If $ARGUMENTS is set: rebuild only that service
   - If empty: rebuild all services with local builds (not infra-only images)

2. **Rebuild**:
   ```bash
   # Specific service
   docker compose build $ARGUMENTS && docker compose up -d $ARGUMENTS
   
   # All services
   docker compose build && docker compose up -d
   ```

3. **Wait for health checks** (up to 60s):
   ```bash
   docker compose ps
   ```
   Look for all services showing `healthy` or `running`.

4. **Verify logs** for startup errors:
   ```bash
   docker compose logs --tail=50 $ARGUMENTS
   ```

5. **Report**:
   - Services restarted
   - Any startup errors found
   - Health check status

6. **If errors found**: run `/analyze-logs` immediately.
