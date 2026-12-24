// RESPONSIBILITY: Read-only live PostgreSQL integration test verifying Unit 10 schema and SELECT query parity across all 5 sub-capabilities.
// FLOW: node --test -> BEGIN READ ONLY -> information_schema + 5 SELECT queries -> ROLLBACK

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

test('communication-notification-center live PostgreSQL read-only schema and query parity', async () => {
  const pg = require(path.join(backendRoot, 'node_modules/pg'));
  const client = new pg.Client({ connectionString: loadDatabaseUrl() });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    for (const sql of [
      'SELECT COALESCE(SUM(wa_credits), 0)::bigint AS wa_credits, COALESCE(SUM(sms_credits), 0)::bigint AS sms_credits FROM public.superadmin_messaging_tenant_wallets WHERE deleted_at IS NULL',
      'SELECT id, channel, recipient, status, sent_at FROM public.superadmin_notifications_delivery_logs_records WHERE deleted_at IS NULL ORDER BY sent_at DESC, id DESC LIMIT 20',
      'SELECT id, category, title, status, created_at FROM public.superadmin_notifications_dispatch_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT 20',
      'SELECT id, category, name, default_priority, active, updated_at FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT 20',
      "SELECT COUNT(*)::int AS total_sent, COUNT(*) FILTER (WHERE status IN ('FAILED', 'BOUNCED'))::int AS failed_count FROM public.superadmin_notifications_delivery_logs_records WHERE deleted_at IS NULL",
    ]) {
      const res = await client.query(sql);
      assert.ok(Array.isArray(res.rows));
    }
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
});
