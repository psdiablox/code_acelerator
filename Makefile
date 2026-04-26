.PHONY: up down restart logs status clean rebuild infra test pull

# Start all infrastructure services
up:
	docker compose up -d

# Start only observability + DB infrastructure (no app services)
infra:
	docker compose up -d traefik postgres redis victoriametrics victoria-logs vector grafana langfuse

# Stop all services
down:
	docker compose down

# Stop and remove all volumes (DESTRUCTIVE)
clean:
	docker compose down -v --remove-orphans

# Rebuild all images and restart
rebuild:
	docker compose build --no-cache && docker compose up -d

# Restart a specific service: make restart svc=backend
restart:
	docker compose restart $(svc)

# Tail logs from all services
logs:
	docker compose logs -f --tail=100

# Tail logs from a specific service: make log svc=backend
log:
	docker compose logs -f --tail=200 $(svc)

# Show container status
status:
	docker compose ps

# Pull latest images
pull:
	docker compose pull

# Run Playwright E2E tests (requires --profile testing)
test:
	docker compose --profile testing run --rm playwright

# Run tests with a specific file: make test-file f=tests/smoke.spec.ts
test-file:
	docker compose --profile testing run --rm playwright npx playwright test $(f)
