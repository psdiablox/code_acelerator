Scaffold a complete frontend app wired into the Acelerator infrastructure.

## Arguments
$ARGUMENTS — framework preference (e.g. "react", "vue"). Defaults to React + TypeScript + Vite.

---

## Hard rule
Read `shared/contracts/api-spec.yaml` before writing a single API call.
The frontend NEVER invents endpoints. If data is missing, use `/api-evolution` to request it.

## Steps

### 1. Read contract and design tokens
```bash
cat shared/contracts/api-spec.yaml
cat shared/design-tokens.json
```
Map every endpoint to a UI flow. Map every design token to a CSS variable.

### 2. Scaffold directory structure
```
frontend/
  src/
    api/
      client.ts        ← axios/fetch wrapper — single source of truth for base URL
      resources.ts     ← typed functions for every contract endpoint
    components/        ← reusable UI components
    pages/             ← route-level components
    hooks/             ← custom React hooks (useItems, useAuth, ...)
    styles/
      tokens.css       ← CSS custom properties from design-tokens.json
      global.css       ← resets + base typography
    types/
      api.ts           ← TypeScript interfaces mirroring the OpenAPI schemas
    App.tsx
    main.tsx
  index.html
  vite.config.ts
  tsconfig.json
  nginx.conf
  Dockerfile
  .dockerignore
```

### 3. package.json essentials
```json
{
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-router-dom": "^6.26.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.5.0",
    "vite": "^5.4.0",
    "vitest": "^2.0.0",
    "@testing-library/react": "^16.0.0",
    "@testing-library/user-event": "^14.5.0"
  }
}
```

### 4. API client pattern — never hardcode URLs
```ts
// src/api/client.ts
const BASE = '/api';  // nginx proxies /api → backend:3000/api

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: (path: string) => request<void>('DELETE', path),
};
```

### 5. TypeScript types — derive from the contract
Create `src/types/api.ts` with interfaces matching every schema in `api-spec.yaml`.
Keep them in sync — if the contract changes, update types immediately.

### 6. Design tokens → CSS variables
```css
/* src/styles/tokens.css */
:root {
  --color-primary: <from design-tokens.json>;
  --color-background: <from design-tokens.json>;
  --font-size-md: <from design-tokens.json>;
  /* ... */
}
```
Components use `var(--color-primary)` — never hardcode hex values.

### 7. nginx.conf — proxy /api to backend
```nginx
server {
  listen 80;
  root /usr/share/nginx/html;

  location / {
    try_files $uri $uri/ /index.html;
  }

  location /api/ {
    proxy_pass         http://backend:3000/api/;
    proxy_set_header   Host              $host;
    proxy_set_header   X-Real-IP         $remote_addr;
    proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_read_timeout 30s;
  }
}
```

### 8. Dockerfile (multi-stage build)
```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.25-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost/ || exit 1
```

### 9. Wire into docker-compose.yml
Add the frontend service. Set `depends_on: backend` with `condition: service_healthy`.
Add playwright `depends_on` entry for `frontend`.

### 10. Update Playwright tests
Replace `playwright/tests/smoke.spec.ts` with tests for the actual UI flows.
