Analyze database queries for N+1 patterns, missing indexes, and performance issues. Apply fixes.

## Arguments
$ARGUMENTS — service or file to analyze (e.g. "backend/src/routes/"). If empty, scan all route files.

## Steps

### 1. Find all database queries in the codebase
```bash
grep -rn "\.query\|\.find\|\.select\|prisma\.\|knex\." $ARGUMENTS --include="*.js" --include="*.ts"
```
List every query and which route/function it belongs to.

### 2. Detect N+1 patterns
**N+1 = a query inside a loop.** Look for:
```js
// BAD — N+1: 1 query for the list + N queries for each item's author
const posts = await db.query('SELECT * FROM posts');
for (const post of posts.rows) {
  post.author = await db.query('SELECT * FROM users WHERE id = $1', [post.user_id]);
}

// GOOD — 1 query with JOIN
const result = await db.query(`
  SELECT p.*, u.name AS author_name, u.email AS author_email
  FROM posts p
  JOIN users u ON u.id = p.user_id
`);
```
Fix by rewriting as a single JOIN query or using a `WHERE id = ANY($1)` batch load.

### 3. Check existing indexes
```bash
docker compose exec postgres psql -U acelerator -d acelerator -c "
  SELECT schemaname, tablename, indexname, indexdef
  FROM pg_indexes
  WHERE schemaname = 'public'
  ORDER BY tablename, indexname;"
```

### 4. Identify missing indexes
For each query, check if the `WHERE` columns are indexed:
```sql
-- Test a query's execution plan
EXPLAIN ANALYZE SELECT * FROM posts WHERE user_id = 1 AND deleted_at IS NULL;
```
Look for `Seq Scan` on large tables — these need an index.
`Index Scan` is good. `Seq Scan` on < 1000 rows is acceptable.

### 5. Common index patterns to check
```sql
-- Foreign keys (almost always need an index)
CREATE INDEX IF NOT EXISTS posts_user_id_idx ON posts (user_id);

-- Soft delete (partial index — only indexes non-deleted rows)
CREATE UNIQUE INDEX IF NOT EXISTS users_email_active_idx
  ON users (email) WHERE deleted_at IS NULL;

-- Compound index for common filter + sort
CREATE INDEX IF NOT EXISTS posts_user_created_idx
  ON posts (user_id, created_at DESC);

-- Full-text search
CREATE INDEX IF NOT EXISTS posts_title_fts_idx
  ON posts USING gin(to_tsvector('english', title));
```

### 6. Check for missing pagination
Any query returning a list without `LIMIT` is a potential DoS:
```js
// BAD
await db.query('SELECT * FROM posts');

// GOOD
const { limit = 20, offset = 0 } = req.query;
await db.query('SELECT * FROM posts ORDER BY created_at DESC LIMIT $1 OFFSET $2',
  [Math.min(limit, 100), offset]);
```

### 7. Write and apply migrations for new indexes
Create `backend/src/db/migrations/NNN_add_indexes.sql` following `/db-schema` conventions.
Apply it immediately:
```bash
docker compose exec postgres psql -U acelerator -d acelerator \
  -f /path/to/migration.sql
```

### 8. Verify improvement
Re-run `EXPLAIN ANALYZE` on the same query after adding the index. Confirm Seq Scan is gone.

### 9. Report
- N+1 patterns found and fixed
- Indexes added
- Queries that now use index scans
- Any slow queries that need further investigation
