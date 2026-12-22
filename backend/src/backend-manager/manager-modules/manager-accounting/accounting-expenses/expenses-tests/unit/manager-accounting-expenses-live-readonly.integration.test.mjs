// RESPONSIBILITY: Read-only live PostgreSQL verification of all manager branch expense SQL queries (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const CAT_ID = '33333333-3333-4333-8333-333333333333';
const EXP_ID = '44444444-4444-4444-8444-444444444444';

test('manager accounting-expenses SQL executes cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    await client.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [BRANCH_ID, LIB_ID],
    );
    await client.query(
      `SELECT 1 AS ok FROM public.admin_expense_categories WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [CAT_ID, LIB_ID],
    );
    const tz = await client.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ))::date::text AS "businessDate"`,
      [LIB_ID, 'Asia/Kolkata'],
    );
    assert.match(tz.rows[0].businessDate, /^\d{4}-\d{2}-\d{2}$/);

    const listed = await client.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", expense_date::text AS "expenseDate",
              category_id::text AS "categoryId", category_name AS "categoryName", description,
              amount_minor::text AS "amountMinor", currency, paid_by AS "paidBy", mode::text AS mode,
              vendor_name AS "vendorName", voucher_no AS "voucherNo", receipt_url AS "receiptUrl",
              is_petty_cash_request AS "isPettyCashRequest", requested_by AS "requestedBy",
              status::text AS status, notes
         FROM public.admin_expenses
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = ANY($2::text[])
        ORDER BY expense_date DESC, created_at DESC, id DESC
        LIMIT $3::int OFFSET $4::int`,
      [LIB_ID, ['APPROVED'], 20, 0],
    );
    assert.ok(Array.isArray(listed.rows));

    await client.query(
      `SELECT id::text AS id FROM public.admin_expenses
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL LIMIT 1`,
      [LIB_ID, EXP_ID, BRANCH_ID],
    );
    await client.query(
      `SELECT branch_id::text AS "branchId" FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [LIB_ID],
    );
    await client.query(
      `SELECT id::text AS "branchId" FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [LIB_ID],
    );

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
