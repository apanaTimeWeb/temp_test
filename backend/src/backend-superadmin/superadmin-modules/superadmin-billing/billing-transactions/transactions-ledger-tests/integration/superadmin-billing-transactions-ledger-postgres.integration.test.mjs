// RESPONSIBILITY: Read-only PostgreSQL integration test verifying Unit 07 schema parity and live SQL projection query.
// FLOW: node --test -> BEGIN READ ONLY -> information_schema + projection SELECT -> ROLLBACK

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
  const envPath = path.join(backendRoot, '.env');
  const content = fs.readFileSync(envPath, 'utf8');
  const match = content.match(/^DATABASE_URL=(.+)$/m);
  if (!match) throw new Error('DATABASE_URL missing from backend/.env');
  return match[1].trim();
}

test('billing-transactions live PostgreSQL read-only schema and query parity', async () => {
  const pg = require(path.join(backendRoot, 'node_modules/pg'));
  const client = new pg.Client({ connectionString: loadDatabaseUrl() });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');

    const colRes = await client.query(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'superadmin_billing_invoices_records'`,
    );
    const cols = new Set(colRes.rows.map((r) => r.column_name));
    for (const required of [
      'id',
      'invoice_number',
      'tenant',
      'amount',
      'subtotal',
      'method',
      'gateway',
      'status',
      'utr',
      'failure_reason',
      'invoice_date',
      'updated_at',
      'deleted_at',
    ]) {
      assert.ok(cols.has(required), `Missing required column: ${required}`);
    }

    const sql = `SELECT id::text AS id, invoice_number, tenant,
      COALESCE(amount, subtotal, 0)::numeric(18,2)::text AS amount,
      method, gateway, status, utr, failure_reason, invoice_date, updated_at
      FROM public.superadmin_billing_invoices_records
      WHERE deleted_at IS NULL
      ORDER BY updated_at DESC, id DESC
      LIMIT 200`;
    const rows = await client.query(sql);
    assert.ok(Array.isArray(rows.rows));
    for (const row of rows.rows) {
      assert.equal(typeof row.id, 'string');
      assert.match(String(row.amount), /^-?\d+\.\d{2}$/);
    }

    const filtered = await client.query(
      `SELECT id::text AS id
       FROM public.superadmin_billing_invoices_records
       WHERE deleted_at IS NULL
         AND LOWER(TRIM(COALESCE(gateway, ''))) = $1
       ORDER BY updated_at DESC, id DESC
       LIMIT 200`,
      ['razorpay'],
    );
    assert.ok(Array.isArray(filtered.rows));
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
});
