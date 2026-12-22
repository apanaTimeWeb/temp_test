// RESPONSIBILITY: Read-only live PostgreSQL parity integration test for billing-invoices and accounting-financial-ledger SQL queries.
// FLOW: node --env-file=.env --test -> superadmin-billing-invoices-live-readonly.integration.test.mjs -> PostgreSQL (BEGIN READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import test from 'node:test';

import pg from 'pg';

const { Client } = pg;

test('billing-invoices and accounting-financial-ledger SELECT SQL execute cleanly read-only on migrated PostgreSQL', async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    const countRes = await client.query(
      `SELECT count(*)::int AS total
       FROM public.superadmin_billing_invoices_records
       WHERE deleted_at IS NULL
         AND ($1::text IS NULL OR id ILIKE $1::text ESCAPE '\\' OR invoice_number ILIKE $1::text ESCAPE '\\' OR tenant ILIKE $1::text ESCAPE '\\' OR gst ILIKE $1::text ESCAPE '\\')
         AND ($2::text IS NULL OR status = $2::text)
         AND ($3::text IS NULL OR billing_cycle = $3::text)
         AND ($4::text IS NULL OR gateway = $4::text)`,
      [null, null, null, null],
    );
    assert.ok(Number(countRes.rows[0]?.total) >= 0);

    const itemsRes = await client.query(
      `SELECT id, invoice_number, library_id, tenant, legal_name, billing_address, city_state_pin,
              invoice_date, due_date, amount, subtotal, discount, cgst, sgst, igst, tax_type,
              status, method, gateway, gst, phone, email, contact, plan_name, billing_cycle,
              paid_amount, balance_due, retry_count, failure_reason, webhook_verified, credit_note_id,
              items, revision, updated_at
       FROM public.superadmin_billing_invoices_records
       WHERE deleted_at IS NULL
       ORDER BY updated_at DESC, id DESC
       LIMIT $1::int OFFSET $2::int`,
      [10, 0],
    );
    assert.ok(Array.isArray(itemsRes.rows));

    const policyRes = await client.query(
      `SELECT max_retries, retry_interval_hours, grace_days_before_suspension,
              auto_suspend_on_final_failure, notify_whatsapp_on_failure, notify_email_on_failure, updated_at
       FROM public.superadmin_billing_failure_policies
       WHERE id = 'default' LIMIT 1`,
    );
    assert.ok(Array.isArray(policyRes.rows));

    const ledgerRes = await client.query(
      `SELECT j.id AS journal_id, j.library_id AS library_id, j.source_type AS reference_type,
              j.journal_reference AS reference_id,
              COALESCE(SUM(CASE WHEN e.direction = 'DEBIT' THEN e.amount_minor_units ELSE 0 END), 0)::text AS total_debit_minor,
              COALESCE(SUM(CASE WHEN e.direction = 'CREDIT' THEN e.amount_minor_units ELSE 0 END), 0)::text AS total_credit_minor,
              j.currency AS currency, j.occurred_at AS posted_at
       FROM public.superadmin_accounting_ledger_journals j
       LEFT JOIN public.superadmin_accounting_ledger_entries e
         ON e.journal_id = j.id AND e.library_id = j.library_id AND e.currency = j.currency
       WHERE ($1::uuid IS NULL OR j.library_id = $1::uuid)
       GROUP BY j.id, j.library_id, j.source_type, j.journal_reference, j.currency, j.occurred_at
       ORDER BY j.occurred_at DESC, j.id DESC
       LIMIT $2 OFFSET $3`,
      [null, 10, 0],
    );
    assert.ok(Array.isArray(ledgerRes.rows));

    const libsRes = await client.query(
      `SELECT id::text AS id, code, name, city, state, address, postal_code, legal_business_name,
              contact_email, contact_phone, tax_registration_number, status
       FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 100`,
    );
    assert.ok(Array.isArray(libsRes.rows));

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
