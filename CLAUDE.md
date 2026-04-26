# Acelerator — Multi-Agent Fullstack Engineering System

## Agent Roles

| Agent | Responsibility |
|-------|----------------|
| **orchestrator** | Breaks work into steps, controls the feedback loop |
| **backend-agent** | Defines OpenAPI contracts FIRST, then implements the API |
| **frontend-agent** | Implements UI consuming contracts — never invents endpoints |
| **security-agent** | Audits after each major feature, reports only (does not fix) |
| **design-agent** | Validates UI against `shared/design-tokens.json` |

**Hard rules:**
- No contract in `shared/contracts/` → no frontend work starts
- Every deploy → run `/feedback-loop`
- Every feature → security audit before marking done
- Anything unclear → ask before building

---

## Infrastructure

Start everything: `make infra`

| Service | URL | Notes |
|---------|-----|-------|
| Traefik dashboard | http://localhost:8080 | Reverse proxy |
| VictoriaMetrics | http://localhost:8428/vmui/ | Prometheus-compatible metrics |
| VictoriaLogs | http://localhost:9428/select/vmui/ | Log storage + query UI |
| Langfuse | http://localhost:3001 | LLM traces — register on first use |
| PostgreSQL | localhost:5432 | See `.env` for credentials |
| Redis | localhost:6379 | — |

---

## Observability — What Was Proven Working

### Log Pipeline
```
Container stdout/stderr
    → Vector (docker_logs source, Docker socket)
    → enrichment: strips "acelerator-" prefix, normalizes pino numeric levels
    → VictoriaLogs at /insert/loki/api/v1/push  ← CORRECT path (confirmed)
```

**Critical:** Vector's `loki` sink appends `/loki/api/v1/push` to the endpoint.
Set `endpoint = "http://victoria-logs:9428/insert"` → full path becomes `/insert/loki/api/v1/push`.
Setting `endpoint = "http://victoria-logs:9428"` → wrong path `/loki/api/v1/push` → **400 Bad Request**.

### Service labels in VictoriaLogs
Vector strips the `"acelerator-"` prefix from container names.
- Container `acelerator-backend` → label `service:backend`
- Container `acelerator-frontend` → label `service:frontend`
- Query: `service:backend level:error _time:1h`

### Pino log levels
Pino emits numeric levels (30=info, 40=warn, 50=error). Vector normalizes them to strings.
`level:error` in LogsQL works correctly for pino-based services.

### Metrics Pipeline
VictoriaMetrics scrapes targets defined in `victoria/scrape.yml` every 15s.
Add app service metrics endpoints there when the app is built.

### Traefik Docker provider
This host's Docker daemon requires API ≥ 1.40. Traefik defaults to 1.24.
Fix: `environment: DOCKER_API_VERSION: "1.41"` in the traefik service.

---

## Skills (Slash Commands)

| Command | What it does |
|---------|-------------|
| `/analyze-logs [service]` | Query VictoriaLogs, fix errors found |
| `/analyze-traces [service]` | Query VictoriaMetrics, fix slow endpoints |
| `/deploy [service]` | Build + start + verify health |
| `/run-tests [service]` | Unit + integration tests |
| `/run-playwright [file]` | E2E tests, screenshot capture |
| `/refactor [path]` | Code quality review |
| `/api-evolution <description>` | Evolve contract + update consumers |
| `/feedback-loop [service]` | Full cycle: deploy → test → logs → traces → fix |

---

## Shared Workspace

```
shared/
  contracts/          ← backend-agent writes OpenAPI specs here FIRST
  decisions.log       ← every agent decision is logged here
  logs-analysis/      ← /analyze-logs writes reports here
  traces-analysis/    ← /analyze-traces writes reports here
  design-tokens.json  ← design-agent populates colors, fonts, spacing
```

---

## Development Flow (Per Feature)

```
1. Clarify requirement — ask if anything is unclear
2. backend-agent → write contract to shared/contracts/api-spec.yaml
3. frontend-agent → implement UI against the contract
4. /feedback-loop  (deploy → test → analyze logs → fix)
5. security-agent audit
6. design-agent validation
7. orchestrator decides next feature
```

---

## Adding a New Application Service

Checklist when adding `backend` or `frontend` to `docker-compose.yml`:

```yaml
your-service:
  build:
    context: ./your-service
    dockerfile: Dockerfile
  container_name: acelerator-your-service
  restart: unless-stopped
  networks:
    - acelerator
  # Health check — required so dependent services wait correctly
  healthcheck:
    test: ["CMD", "wget", "-qO-", "http://localhost:<PORT>/health"]
    interval: 10s
    timeout: 5s
    retries: 5
  # Traefik routing
  labels:
    - traefik.enable=true
    - traefik.http.routers.your-service.rule=Host(`your-service.localhost`)
    - traefik.http.services.your-service.loadbalancer.server.port=<PORT>
```

Then:
1. **Logs** — use a structured JSON logger (pino for Node, structlog for Python). Vector picks them up automatically.
2. **Metrics** — expose `GET /metrics` in Prometheus format. Add to `victoria/scrape.yml`.
3. **Playwright** — update `depends_on` in the playwright service to include the new service.
4. **Frontend proxy** — if the frontend nginx proxies to backend, set the nginx upstream to the Docker service name (e.g. `proxy_pass http://backend:3000/api/`).

---

## Playwright

- Image and `@playwright/test` npm package **must be the same version**.
- Currently pinned to `1.59.1` in both `playwright/Dockerfile` and `playwright/package.json`.
- Tests mount `./playwright/tests` at runtime — edit tests without rebuilding.
- The `playwright.config.ts` and `node_modules` are baked into the image — changes there require a rebuild.
- `BASE_URL` defaults to `http://frontend` (Docker internal). Set `PLAYWRIGHT_BASE_URL` in `.env` to override.
- `VICTORIA_LOGS_URL` is `http://victoria-logs:9428` inside Docker.

### Test writing conventions
- Don't assert exact item counts when tests run in parallel — use relative counts (`before + 1`).
- Add unique timestamps to item names to avoid collision between parallel workers.
- The observability test: make an API call → wait 8s for Vector to batch → query VictoriaLogs → verify log exists.

---

## Common Commands

```bash
make infra          # Start all infra services (no app)
make up             # Start everything
make down           # Stop all services
make clean          # Stop + delete all volumes (DESTRUCTIVE)
make rebuild        # Rebuild images + restart
make logs           # Tail all logs
make log svc=X      # Tail logs for one service
make status         # Show container status
make test           # Run Playwright E2E tests
```
