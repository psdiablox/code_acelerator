Add a new service to docker-compose.yml following the Acelerator infrastructure patterns.

## Arguments
$ARGUMENTS — service name and type (e.g. "worker node", "redis-commander", "mailhog")

## Steps

### 1. Read the current docker-compose.yml
```bash
cat docker-compose.yml
```
Understand what's already there before adding.

### 2. Service block template
```yaml
# ─── <Service Name> ──────────────────────────────────────────────────────────
your-service:
  image: <image>:<pinned-tag>           # NEVER use :latest for third-party images
  container_name: acelerator-your-service
  restart: unless-stopped
  networks:
    - acelerator

  # Health check — required if other services depend on this one
  healthcheck:
    test: ["CMD", "wget", "-qO-", "http://localhost:<PORT>/health"]
    interval: 10s
    timeout: 5s
    retries: 5

  # Only expose ports that need to be reachable from the host
  ports:
    - "<HOST>:<CONTAINER>"

  # Environment from .env
  environment:
    SOME_VAR: ${SOME_VAR:-default}

  # Named volume for persistent data
  volumes:
    - your-service-data:/data

  # Depend on what this service actually needs
  depends_on:
    postgres:
      condition: service_healthy

  # Traefik routing label (only if this service has a web UI)
  labels:
    - traefik.enable=true
    - traefik.http.routers.your-service.rule=Host(`your-service.localhost`)
    - traefik.http.services.your-service.loadbalancer.server.port=<PORT>
```

### 3. Rules for image tags
- **DO**: `postgres:16-alpine`, `redis:7-alpine`, `node:20-alpine` — pinned major version
- **DO NOT**: `postgres:latest` — breaks on major version upgrades without warning
- **Exception**: `victoriametrics/victoria-metrics:latest` is acceptable for internal tooling

### 4. Networking
- All services join `acelerator` network
- Services talk to each other by `container_name` or `service name`
- Only expose ports to host when needed for development access
- Inter-service calls use internal ports (not the host-mapped port)

### 5. Persistent data
If the service stores data, add a named volume:
```yaml
# Under volumes: at the bottom of docker-compose.yml
your-service-data:
```
Named volumes survive `docker compose down` but are deleted by `docker compose down -v`.

### 6. Secrets and config
- Passwords and keys go in `.env`, referenced via `${VAR:-default}` in compose
- Never hardcode secrets in docker-compose.yml
- Add new vars to `.env.example` with a comment

### 7. If building a custom image
```yaml
your-service:
  build:
    context: ./your-service
    dockerfile: Dockerfile
```
Write a proper multi-stage Dockerfile. Add `.dockerignore`.

### 8. After adding
```bash
docker compose up -d your-service
docker compose logs your-service
docker compose ps
```
Verify the service comes up healthy before moving on.
