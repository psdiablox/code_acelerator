Query VictoriaMetrics for performance issues: slow endpoints, high error rates, memory/CPU anomalies.

## Arguments
$ARGUMENTS — optional service or metric prefix to narrow search. If empty, check all.

## Steps

1. **Check Traefik request error rate** (available even before app metrics are instrumented):
   ```bash
   curl -s "http://localhost:8428/api/v1/query?query=rate(traefik_service_requests_total{code=~\"5..\"}[5m])"
   ```

2. **Check Traefik request latency** (if histogram is enabled):
   ```bash
   curl -s "http://localhost:8428/api/v1/query?query=histogram_quantile(0.95,rate(traefik_service_request_duration_seconds_bucket[5m]))"
   ```

3. **Check app-level metrics** (once services expose /metrics):
   ```bash
   # Request rate per route
   curl -s "http://localhost:8428/api/v1/query?query=rate(http_requests_total[5m])"
   # p95 latency per route
   curl -s "http://localhost:8428/api/v1/query?query=histogram_quantile(0.95,rate(http_request_duration_seconds_bucket[5m]))"
   ```

4. **Check memory and CPU** (from default process metrics):
   ```bash
   curl -s "http://localhost:8428/api/v1/query?query=process_resident_memory_bytes"
   curl -s "http://localhost:8428/api/v1/query?query=rate(process_cpu_seconds_total[1m])"
   ```

5. **Identify bottlenecks:**
   - p95 > 500ms → flag as slow, check DB queries, N+1 patterns, missing indexes
   - error rate > 1% → check logs for the matching time window
   - memory growing over time → possible leak, check long-running operations

6. **Write report** to `shared/traces-analysis/YYYY-MM-DD-HH.md`

## VictoriaMetrics quick reference
- UI: http://localhost:8428/vmui/
- Range query: `GET /api/v1/query_range?query=<promql>&start=<unix>&end=<unix>&step=15s`
- Instant query: `GET /api/v1/query?query=<promql>`
- Add new scrape targets in `victoria/scrape.yml`, then restart victoriametrics.
