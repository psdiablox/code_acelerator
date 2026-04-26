Design a PostgreSQL schema for a feature: tables, indexes, constraints, and migration files.

## Arguments
$ARGUMENTS — describe the data model (e.g. "users, sessions, and posts with tags")

## Steps

### 1. Read existing migrations first
```bash
ls backend/src/db/migrations/
cat backend/src/db/migrations/*.sql
```
Never modify existing migrations. Always add a new numbered file.

### 2. Design principles
- **Every table needs**: `id SERIAL PRIMARY KEY`, `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- **Soft deletes**: prefer `deleted_at TIMESTAMPTZ` over hard DELETE for user data
- **Foreign keys**: always `ON DELETE` clause — choose `CASCADE`, `SET NULL`, or `RESTRICT` explicitly
- **Unique constraints**: use `UNIQUE` not application-level deduplication
- **Text fields**: use `TEXT` not `VARCHAR(n)` unless the limit is a real business constraint
- **Timestamps**: always `TIMESTAMPTZ` (with timezone), never `TIMESTAMP`
- **Enums**: prefer `TEXT` + `CHECK` constraint over PG `ENUM` type (easier to migrate)
- **JSON columns**: use `JSONB` not `JSON` (indexed, binary, faster)
- **Booleans**: use `BOOLEAN NOT NULL DEFAULT false` — never nullable booleans

### 3. Index rules — index what you query, not everything
Add an index for:
- Every foreign key column
- Every column used in `WHERE` clauses in common queries
- Compound indexes for `(col_a, col_b)` when both appear in the same `WHERE`
- `UNIQUE` indexes for natural keys (email, slug, etc.)

Do NOT index:
- Low-cardinality columns (boolean, status with 2-3 values) — use partial index if needed
- Columns never queried in WHERE/JOIN

### 4. Write the migration file
File: `backend/src/db/migrations/NNN_<description>.sql`
```sql
-- NNN_create_users.sql

BEGIN;

CREATE TABLE users (
  id           SERIAL PRIMARY KEY,
  email        TEXT NOT NULL,
  name         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role         TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at   TIMESTAMPTZ
);

CREATE UNIQUE INDEX users_email_idx ON users (email) WHERE deleted_at IS NULL;
CREATE INDEX users_created_at_idx ON users (created_at);

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
```

### 5. Write a rollback migration
File: `backend/src/db/migrations/NNN_<description>_down.sql`
```sql
BEGIN;
DROP TABLE IF EXISTS users CASCADE;
DROP FUNCTION IF EXISTS set_updated_at CASCADE;
COMMIT;
```

### 6. Apply the migration (inside Docker)
```bash
docker compose exec postgres psql -U acelerator -d acelerator \
  -f /docker-entrypoint-initdb.d/NNN_create_users.sql
```
Or connect via a migration runner (Flyway, node-pg-migrate, etc.) if one is configured.

### 7. Verify
```bash
docker compose exec postgres psql -U acelerator -d acelerator \
  -c "\d+ users"
```
Check columns, types, nullability, indexes, and foreign keys all look correct.

### 8. Update shared/decisions.log
```
[DATE] [backend-agent] Created schema for <feature> — tables: <list>, indexes: <count>
```
