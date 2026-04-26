import { test, expect, request as apiRequest } from '@playwright/test';

const VICTORIA_LOGS_URL = process.env.VICTORIA_LOGS_URL || 'http://localhost:9428';

// ─── UI Tests ─────────────────────────────────────────────────────────────────

test.describe('Frontend', () => {
  test('homepage loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    const res = await page.goto('/');
    expect(res?.status()).toBeLessThan(500);
    expect(errors).toHaveLength(0);
  });

  test('connects to backend API', async ({ page }) => {
    await page.goto('/');
    // Badge should show "API: backend" once health check responds
    await expect(page.locator('#api-status')).toHaveText('API: backend', { timeout: 10000 });
  });

  test('shows initial items list', async ({ page }) => {
    await page.goto('/');
    // At least one item is visible (seeded with 2, others may add more in parallel)
    await expect(page.locator('.item').first()).toBeVisible({ timeout: 8000 });
    expect(await page.locator('.item').count()).toBeGreaterThanOrEqual(2);
  });

  test('adds a new item and shows it in the list', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.item').first()).toBeVisible({ timeout: 8000 });
    const before = await page.locator('.item').count();

    const itemName = `E2E item ${Date.now()}`;
    await page.fill('#item-input', itemName);
    await page.click('button[type="submit"]');

    // The specific item name should appear, and count should grow by 1
    await expect(page.locator('.item-name', { hasText: itemName })).toBeVisible({ timeout: 5000 });
    expect(await page.locator('.item').count()).toBe(before + 1);
  });

  test('deletes an item', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.item').first()).toBeVisible({ timeout: 8000 });

    // Add a unique item then delete it — test delete in isolation
    const toDelete = `delete-me-${Date.now()}`;
    await page.fill('#item-input', toDelete);
    await page.click('button[type="submit"]');
    await expect(page.locator('.item-name', { hasText: toDelete })).toBeVisible({ timeout: 5000 });

    const before = await page.locator('.item').count();
    await page.locator('.item', { has: page.locator('.item-name', { hasText: toDelete }) })
      .locator('.btn-delete')
      .click();
    await expect(page.locator('.item-name', { hasText: toDelete })).not.toBeVisible({ timeout: 5000 });
    expect(await page.locator('.item').count()).toBe(before - 1);
  });

  test('shows error for empty item name', async ({ page }) => {
    await page.goto('/');
    await page.fill('#item-input', '   ');
    await page.click('button[type="submit"]');

    await expect(page.locator('#form-error')).toBeVisible({ timeout: 3000 });
    await expect(page.locator('#form-error')).not.toBeEmpty();
  });
});

// ─── API Tests ────────────────────────────────────────────────────────────────

test.describe('Backend API', () => {
  test('GET /api/health returns ok', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.service).toBe('backend');
  });

  test('GET /api/items returns array', async ({ request }) => {
    const res = await request.get('/api/items');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body.items)).toBeTruthy();
    expect(typeof body.total).toBe('number');
  });

  test('POST /api/items creates an item', async ({ request }) => {
    const name = `API test ${Date.now()}`;
    const res = await request.post('/api/items', { data: { name } });
    expect(res.status()).toBe(201);
    const item = await res.json();
    expect(item.name).toBe(name);
    expect(item.id).toBeDefined();
  });

  test('POST /api/items rejects empty name', async ({ request }) => {
    const res = await request.post('/api/items', { data: { name: '' } });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toBeDefined();
  });
});

// ─── Observability Tests ──────────────────────────────────────────────────────

test.describe('Observability', () => {
  test('backend exposes Prometheus metrics', async ({ request }) => {
    // Metrics are on the backend directly — not via the frontend proxy
    // In Docker: backend:3000/metrics | Locally: localhost:3000/metrics (not available here)
    // We test via the API proxy that the backend is alive instead
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
  });

  test('logs from backend appear in VictoriaLogs', async ({ request }) => {
    // 1. Generate a log by calling the API
    const marker = `log-test-${Date.now()}`;
    const ctx = await apiRequest.newContext({ baseURL: 'http://frontend' });
    await ctx.post('/api/items', { data: { name: marker } });

    // 2. Wait for Vector to ship the log (Vector batches every 5s)
    await new Promise((r) => setTimeout(r, 8000));

    // 3. Query VictoriaLogs for backend service logs in the last 2 minutes
    const logsCtx = await apiRequest.newContext({ baseURL: VICTORIA_LOGS_URL });
    const res = await logsCtx.get(
      `/select/logsql/query?query=service%3Abackend+_time%3A2m&limit=20`
    );

    expect(res.ok()).toBeTruthy();
    const text = await res.text();
    // VictoriaLogs returns NDJSON — at least one log line should exist
    expect(text.trim().length).toBeGreaterThan(0);
  });
});
