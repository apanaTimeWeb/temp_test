// RESPONSIBILITY: Read-only live PostgreSQL integration test verifying all Unit 11 dashboard-overview SQL queries.
// FLOW: node --test -> BEGIN READ ONLY -> executes every repository SELECT -> ROLLBACK

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../../../../../../..');

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL.trim();
  const content = fs.readFileSync(path.join(backendRoot, '.env'), 'utf8');
  const match = content.match(/^DATABASE_URL=(.+)$/m);
  if (!match) throw new Error('DATABASE_URL missing from backend/.env');
  return match[1].trim();
}

test('dashboard-overview live PostgreSQL read-only query parity', async () => {
  const pg = require(path.join(backendRoot, 'node_modules/pg'));
  const client = new pg.Client({ connectionString: loadDatabaseUrl() });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    for (const sql of [
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active, count(*) FILTER (WHERE UPPER(status) = 'SUSPENDED')::int AS suspended FROM public.libraries WHERE deleted_at IS NULL`,
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE LOWER(status) = 'active')::int AS active FROM public.branches WHERE deleted_at IS NULL`,
      `SELECT count(DISTINCT rua.user_id)::int AS total FROM public.role_user_assignments rua JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'admin'`,
      `SELECT count(*) FILTER (WHERE UPPER(status) IN ('ACTIVE', 'TRIAL'))::int AS active, ROUND(COALESCE(SUM(CASE WHEN UPPER(status) IN ('ACTIVE', 'TRIAL') THEN CASE billing_cycle WHEN 'YEARLY' THEN COALESCE(recurring_amount_minor, 0)::numeric / 1200 WHEN 'HALF_YEARLY' THEN COALESCE(recurring_amount_minor, 0)::numeric / 600 ELSE COALESCE(recurring_amount_minor, 0)::numeric / 100 END ELSE 0 END), 0), 0)::bigint AS mrr_inr FROM public.superadmin_saas_subscriptions WHERE deleted_at IS NULL`,
      `SELECT l.id::text AS id, l.name, p.name AS plan_name FROM public.libraries l LEFT JOIN LATERAL (SELECT s.plan_id FROM public.superadmin_saas_subscriptions s WHERE s.library_id = l.id AND s.deleted_at IS NULL AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED') ORDER BY s.updated_at DESC, s.id DESC LIMIT 1) sub ON TRUE LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL WHERE l.deleted_at IS NULL ORDER BY l.created_at DESC, l.id DESC LIMIT 10`,
      `SELECT b.id::text AS id, b.library_id::text AS library_id, b.name FROM public.branches b WHERE b.deleted_at IS NULL AND LOWER(b.status) IN ('pending', 'setup', 'draft') ORDER BY b.created_at DESC, b.id DESC LIMIT 10`,
      `SELECT inv.id::text AS id, inv.amount_minor FROM public.superadmin_billing_invoices inv WHERE inv.deleted_at IS NULL AND UPPER(COALESCE(inv.payment_status, '')) IN ('FAILED', 'OVERDUE', 'PAST_DUE') ORDER BY inv.updated_at DESC, inv.id DESC LIMIT 5`,
      `SELECT s.id::text AS id, s.expires_at FROM public.superadmin_saas_subscriptions s WHERE s.deleted_at IS NULL AND UPPER(s.status) IN ('ACTIVE', 'TRIAL') AND s.expires_at IS NOT NULL AND s.expires_at <= NOW() + INTERVAL '7 days' ORDER BY s.expires_at ASC, s.id ASC LIMIT 5`,
    ]) {
      const res = await client.query(sql);
      assert.ok(Array.isArray(res.rows));
    }
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
});
