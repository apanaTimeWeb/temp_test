// RESPONSIBILITY: Read-only live PostgreSQL parity integration test for billing-revenue-reports SQL queries.
// FLOW: node --env-file=.env --test -> superadmin-billing-outstanding-revenue-reports-postgres.integration.test.mjs -> PostgreSQL (BEGIN READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import test from 'node:test';

import pg from 'pg';

const { Client } = pg;

test('billing-revenue-reports SELECT SQL executes cleanly read-only on migrated PostgreSQL', async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    const rows = await client.query(
      `SELECT id::text AS id, library_id, tenant, invoice_number, due_date, amount, balance_due, subtotal, status, email, contact, phone, updated_at
       FROM public.superadmin_billing_invoices_records
       WHERE deleted_at IS NULL
         AND UPPER(status) IN ('OVERDUE', 'FAILED', 'PARTIALLY PAID', 'PENDING')
       ORDER BY updated_at DESC
       LIMIT $1::int`,
      [200],
    );
    assert.ok(Array.isArray(rows.rows));

    const summary = await client.query(
      `SELECT
         COALESCE(SUM(CASE WHEN updated_at >= DATE_TRUNC('month', NOW()) AND UPPER(status) = 'PAID' THEN COALESCE(amount, 0) ELSE 0 END), 0)::numeric(18,2)::text AS monthly_collected,
         COALESCE(SUM(CASE WHEN updated_at >= DATE_TRUNC('year', NOW()) AND UPPER(status) IN ('PAID', 'PARTIALLY PAID') THEN CASE WHEN COALESCE(paid_amount, 0) > 0 THEN paid_amount ELSE COALESCE(amount, 0) END ELSE 0 END), 0)::numeric(18,2)::text AS annual_revenue,
         COALESCE(SUM(CASE WHEN updated_at >= DATE_TRUNC('year', NOW()) AND UPPER(status) IN ('PAID', 'PARTIALLY PAID') THEN COALESCE(cgst, 0) + COALESCE(sgst, 0) + COALESCE(igst, 0) ELSE 0 END), 0)::numeric(18,2)::text AS annual_gst
       FROM public.superadmin_billing_invoices_records
       WHERE deleted_at IS NULL`,
    );
    assert.equal(summary.rows.length, 1);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
