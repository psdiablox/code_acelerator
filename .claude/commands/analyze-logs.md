Query VictoriaLogs for errors, warnings, and anomalies. Map each finding to a source file. Fix automatically where possible.

## Arguments
$ARGUMENTS — optional service name to narrow the search (e.g. "backend"). If empty, scan all services.

## Important: log level encoding
Services using **pino** (Node.js) emit numeric levels. Vector normalizes them to strings before shipping:
- 50+ → `error`, 40 → `warn`, 30 → `info`, 20 → `debug`
So `level:error` in LogsQL works correctly for all services.

## Steps

1. **Query errors in the last hour:**
   ```bash
   curl -s "http://localhost:9428/select/logsql/query?query=level%3Aerror+_time%3A1h&limit=50"
   ```
   Filter by service if $ARGUMENTS is set:
   ```bash
   curl -s "http://localhost:9428/select/logsql/query?query=service%3A$ARGUMENTS+level%3Aerror+_time%3A1h&limit=50"
   ```
   Also check warnings:
   ```bash
   curl -s "http://localhost:9428/select/logsql/query?query=level%3Awarn+_time%3A1h&limit=30"
   ```
   Response is NDJSON — each line is one log event.

2. **Group by** service + error message pattern. Count occurrences.

3. **For each distinct error:**
   - Identify the responsible file from the stack trace, `req.url`, or module name in the log fields
   - Determine root cause (null reference, missing field, failed DB query, etc.)
   - Rate severity: blocking vs. noise

4. **Fix automatically** where possible:
   - Code bug → edit the file, fix the root cause
   - Bad config → edit the relevant config file
   - Missing env var → note it and ask the user

5. **Write report** to `shared/logs-analysis/YYYY-MM-DD-HH.md`:
   - Errors found (count, service, pattern)
   - Root causes
   - Fixes applied
   - Needs manual attention

6. **If fixes applied** → run `/feedback-loop` to redeploy and confirm errors are gone.

## LogsQL quick reference
```
level:error                          # error level
level:warn                           # warn level
service:backend                      # specific service (label set by Vector)
service:backend level:error          # combine filters
_time:1h                             # last hour
_time:15m                            # last 15 minutes
"connection refused"                 # full-text search
service:backend "null"               # service + text search
```
- UI: http://localhost:9428/select/vmui/
- The `service` label is the Docker container name minus the "acelerator-" prefix.
