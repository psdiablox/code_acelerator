Add Prometheus metrics to a service and wire it into VictoriaMetrics.

## Arguments
$ARGUMENTS — service name (e.g. "backend"). Required.

## Steps

### 1. Check what already exists
```bash
grep -r "prom-client\|prometheus" $ARGUMENTS/package.json $ARGUMENTS/src/
```
Don't add twice.

### 2. Install prom-client (Node.js)
```bash
cd $ARGUMENTS && npm install prom-client
```

### 3. Create a metrics module
File: `$ARGUMENTS/src/middleware/metrics.js`
```js
const { Registry, collectDefaultMetrics, Counter, Histogram } = require('prom-client');

const register = new Registry();

// Default metrics: process CPU, memory, event loop lag, GC, etc.
collectDefaultMetrics({ register, prefix: 'app_' });

// HTTP request counter
const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

// HTTP request duration histogram
const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request latency in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
  registers: [register],
});

// Middleware to track per-request metrics
function metricsMiddleware(req, res, next) {
  const end = httpRequestDuration.startTimer({
    method: req.method,
    route: req.route?.path ?? req.path,
  });
  res.on('finish', () => {
    const labels = { method: req.method, route: req.route?.path ?? req.path, status: res.statusCode };
    end(labels);
    httpRequestsTotal.inc(labels);
  });
  next();
}

async function metricsHandler(req, res) {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
}

module.exports = { register, metricsMiddleware, metricsHandler };
```

### 4. Wire into the app (src/index.js)
```js
const { metricsMiddleware, metricsHandler } = require('./middleware/metrics');

app.use(metricsMiddleware);          // must be before routes
app.get('/metrics', metricsHandler); // must NOT require auth
```

### 5. Add custom business metrics (optional but valuable)
```js
// In the module where it's relevant:
const { Gauge, Counter } = require('prom-client');

const activeUsers = new Gauge({
  name: 'app_active_users',
  help: 'Number of currently active user sessions',
  registers: [register],
});

const ordersCreated = new Counter({
  name: 'app_orders_created_total',
  help: 'Total orders created',
  labelNames: ['status'],
  registers: [register],
});

// Increment when an order is created:
ordersCreated.inc({ status: 'pending' });
```

### 6. Add to victoria/scrape.yml
```yaml
- job_name: $ARGUMENTS
  static_configs:
    - targets: ['$ARGUMENTS:<PORT>']
  metrics_path: /metrics
```

### 7. Restart VictoriaMetrics to pick up new scrape config
```bash
docker compose restart victoriametrics
```

### 8. Verify metrics are flowing
```bash
# Check the endpoint directly
curl -s http://localhost:<HOST_PORT>/metrics | head -20

# Check VictoriaMetrics scraped it
curl -s "http://localhost:8428/api/v1/query?query=http_requests_total" | python3 -m json.tool
```

### 9. Useful PromQL queries once data flows
```promql
# Request rate per route
rate(http_requests_total[5m])

# p95 latency per route
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))

# Error rate (5xx)
rate(http_requests_total{status=~"5.."}[5m])
  / rate(http_requests_total[5m])

# Memory usage
process_resident_memory_bytes
```
Query UI: http://localhost:8428/vmui/
