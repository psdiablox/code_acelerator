Scaffold a complete backend service wired into the Acelerator infrastructure.

## Arguments
$ARGUMENTS — service name and tech (e.g. "backend node", "api-gateway python"). Defaults to Node.js.

## Stack choices
- **Node.js** (default): Express + pino + prom-client + pg/prisma
- **Python**: FastAPI + structlog + prometheus-client + sqlalchemy

---

## Steps

### 1. Read the contract first
```bash
cat shared/contracts/api-spec.yaml
```
The contract defines every route, request body, and response shape. Implement exactly what is there — no more, no less.

### 2. Scaffold directory structure (Node.js example)
```
backend/
  src/
    index.js          ← app entry, middleware wiring, server start
    routes/           ← one file per resource (items.js, users.js, ...)
    middleware/
      logger.js       ← pino-http instance
      metrics.js      ← prom-client counter + histogram middleware
      errorHandler.js ← catches thrown errors, returns consistent JSON
    db/
      client.js       ← pg/prisma client singleton
      migrations/     ← numbered SQL files: 001_init.sql, 002_add_x.sql
  package.json
  Dockerfile
  .dockerignore
```

### 3. package.json dependencies (Node.js)
```json
{
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "pino": "^8.17.0",
    "pino-http": "^9.0.0",
    "prom-client": "^15.0.0",
    "pg": "^8.11.0"
  }
}
```
Use `"type": "commonjs"` (not ESM) — avoids import/require edge cases with older packages.

### 4. Required endpoints (always include these)
```
GET  /health   → { status: "ok", service: "<name>", version: "1.0.0", timestamp: ISO }
GET  /metrics  → Prometheus text format
```
Plus all routes defined in the contract.

### 5. Logging — pino produces JSON, Vector normalizes levels automatically
```js
const pino = require('pino');
const pinoHttp = require('pino-http');
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });
// Use pinoHttp(logger) as middleware for request logs
// Use logger.info({...}, 'message') for custom events
// Always include { service: 'backend' } in log objects
```
Numeric level mapping handled by Vector: 30→info, 40→warn, 50→error.

### 6. Metrics — add to every route handler
```js
const { Registry, collectDefaultMetrics, Counter, Histogram } = require('prom-client');
const register = new Registry();
collectDefaultMetrics({ register });
// Counter: http_requests_total { method, route, status }
// Histogram: http_request_duration_seconds { method, route, status }
// Expose at GET /metrics
```

### 7. Error handler middleware (always last)
```js
app.use((err, req, res, next) => {
  logger.error({ err, service: 'backend' }, 'Unhandled error');
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});
```
Never leak stack traces to the client.

### 8. Dockerfile (multi-stage — never ship dev dependencies)
```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev

FROM node:20-alpine
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY src ./src
COPY package.json ./
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "src/index.js"]
```

### 9. .dockerignore
```
node_modules
*.log
.env
```

### 10. Wire into docker-compose.yml
Add a service block following the template in CLAUDE.md → "Adding a New Application Service".
Set `depends_on: postgres` with `condition: service_healthy`.

### 11. Add metrics scrape target
In `victoria/scrape.yml`, uncomment and fill the backend job:
```yaml
- job_name: backend
  static_configs:
    - targets: ['backend:3000']
  metrics_path: /metrics
```

### 12. Log the decision
```
shared/decisions.log: [DATE] [backend-agent] Scaffolded backend service — <what it does>
```
