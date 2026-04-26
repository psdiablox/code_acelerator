Run a security audit on a service. Report vulnerabilities by severity. Do not fix — report only.

## Arguments
$ARGUMENTS — service to audit (e.g. "backend", "frontend"). If empty, audit the whole app.

## Audit checklist

### A. Authentication & Authorization
- [ ] All non-public endpoints require authentication
- [ ] JWT/session tokens validated on every request (not just at login)
- [ ] Tokens have an expiry (`exp` claim set, refresh token rotation implemented)
- [ ] Password hashing uses bcrypt or argon2 (min cost factor 10) — NEVER MD5/SHA1
- [ ] Auth checks happen in middleware, not scattered in route handlers
- [ ] Role-based access control: users cannot access other users' data
- [ ] Check for IDOR: `GET /api/users/123` — can user 456 access this?

### B. Input Validation
- [ ] All user input is validated at the API boundary (not just in the frontend)
- [ ] String lengths are bounded (`maxLength`)
- [ ] Numeric inputs have min/max
- [ ] No `eval()`, `new Function()`, or `vm.runInContext()` with user input
- [ ] File uploads: check MIME type AND extension, cap file size, store outside webroot
- [ ] SQL: using parameterized queries or ORM — never string concatenation
- [ ] No raw `$where` / `$regex` from user input in MongoDB queries

### C. Injection
- [ ] SQL injection: all queries use `$1, $2` placeholders (pg) or ORM bindings
- [ ] XSS: React auto-escapes JSX, but check `dangerouslySetInnerHTML` uses
- [ ] Command injection: no `exec(userInput)` or `spawn(userInput)` patterns
- [ ] Path traversal: file paths built from user input must be sanitized (`path.basename`)

### D. Secrets & Config
- [ ] No secrets in source code or docker-compose.yml
- [ ] `.env` is in `.gitignore` — never committed
- [ ] `console.log` or `logger.info` never prints passwords, tokens, or PII
- [ ] Error responses do not leak stack traces to clients
- [ ] Database connection strings not logged

### E. HTTP Security
- [ ] CORS is restrictive: `origin` is an explicit list, not `*` in production
- [ ] Rate limiting on auth endpoints (login, register, password reset)
- [ ] `helmet` (Node) or equivalent security headers set:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Content-Security-Policy` configured
- [ ] HTTPS enforced in production (Traefik TLS)

### F. Dependencies
```bash
npm audit --audit-level=high    # Node.js
pip-audit                        # Python
```
- [ ] No HIGH or CRITICAL vulnerabilities in direct dependencies
- [ ] `package-lock.json` / `requirements.txt` committed and pinned

### G. Docker
- [ ] Images run as non-root user
- [ ] No secrets in Dockerfile ENV or ARG instructions
- [ ] `.dockerignore` excludes `.env`, `node_modules`, `*.log`
- [ ] Base images pinned to specific versions

## Output format
Report findings as:
```
CRITICAL  [A.3] JWT not validated on /api/admin routes — any request is authorized
HIGH      [B.2] No length limit on user bio field — potential DoS via large payload
MEDIUM    [E.1] CORS allows all origins (*) — should be restricted to known domains
LOW       [F.1] 2 moderate npm vulnerabilities — not directly exploitable
INFO      [G.1] Backend runs as root in Docker — should use non-root user
```
Do NOT apply fixes in this skill. File findings, let the team prioritize.
