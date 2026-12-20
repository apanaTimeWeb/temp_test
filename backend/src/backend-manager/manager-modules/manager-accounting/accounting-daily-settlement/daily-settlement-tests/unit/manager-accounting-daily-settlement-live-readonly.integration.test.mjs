// RESPONSIBILITY: Read-only live PostgreSQL verification of all manager daily settlement SQL queries (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const SETTLEMENT_ID = '33333333-3333-4333-8333-333333333333';

test('manager accounting-daily-settlement SQL executes cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    const tz = await client.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ))::date::text AS "businessDate"`,
      [LIB_ID, 'Asia/Kolkata'],
    );
    assert.match(tz.rows[0].businessDate, /^\d{4}-\d{2}-\d{2}$/);

    await client.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [BRANCH_ID, LIB_ID],
    );
    await client.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
      [LIB_ID],
    );

    const listed = await client.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", settlement_date::text AS "settlementDate",
              shift_name AS "shiftName", manager_id::text AS "managerId", manager_name AS "managerName",
              opening_cash_minor::text AS "openingCashMinor", cash_collected_minor::text AS "cashCollectedMinor",
              upi_collected_minor::text AS "upiCollectedMinor", expenses_paid_minor::text AS "expensesPaidMinor",
              expected_closing_cash_minor::text AS "expectedClosingCashMinor",
              actual_handover_cash_minor::text AS "actualHandoverCashMinor",
              difference_minor::text AS "differenceMinor", currency,
              bank_deposit_slip_url AS "bankDepositSlipUrl", bank_reference_number AS "bankReferenceNumber",
              manager_notes AS "managerNotes", status::text AS status
         FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = ANY($2::text[])
        ORDER BY settlement_date DESC, created_at DESC, id DESC
        LIMIT $3::int OFFSET $4::int`,
      [LIB_ID, ['PENDING_APPROVAL', 'DISCREPANCY_FLAGGED'], 20, 0],
    );
    assert.ok(Array.isArray(listed.rows));

    await client.query(
      `SELECT id::text AS id FROM public.admin_daily_settlements
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL LIMIT 1`,
      [LIB_ID, SETTLEMENT_ID, BRANCH_ID],
    );

    const kpis = await client.query(
      `SELECT
        COALESCE((
          SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0))::bigint::text
            FROM public.admin_payments
           WHERE library_id = $1::uuid AND payment_date = $2::date AND mode = 'CASH'
             AND status::text IN ('PAID', 'COMPLETED') AND deleted_at IS NULL AND branch_id = $3::uuid
        ), '0') AS "totalCashCollectedMinor",
        COALESCE((
          SELECT SUM(amount_minor + COALESCE(late_fee_minor, 0))::bigint::text
            FROM public.admin_payments
           WHERE library_id = $1::uuid AND payment_date = $2::date AND mode <> 'CASH'
             AND status::text IN ('PAID', 'COMPLETED') AND deleted_at IS NULL AND branch_id = $3::uuid
        ), '0') AS "totalUpiCollectedMinor",
        COALESCE((
          SELECT SUM(amount_minor)::bigint::text
            FROM public.admin_expenses
           WHERE library_id = $1::uuid AND expense_date = $2::date AND mode = 'CASH'
             AND status::text <> 'REJECTED' AND deleted_at IS NULL AND branch_id = $3::uuid
        ), '0') AS "totalExpensesMinor",
        COALESCE((
          SELECT COUNT(*) FILTER (WHERE status::text IN ('PENDING_APPROVAL', 'DISCREPANCY_FLAGGED'))::int
            FROM public.admin_daily_settlements
           WHERE library_id = $1::uuid AND settlement_date = $2::date AND deleted_at IS NULL AND branch_id = $3::uuid
        ), 0) AS "pendingCount",
        COALESCE((
          SELECT COUNT(*) FILTER (WHERE status::text = 'APPROVED')::int
            FROM public.admin_daily_settlements
           WHERE library_id = $1::uuid AND settlement_date = $2::date AND deleted_at IS NULL AND branch_id = $3::uuid
        ), 0) AS "settledCount"`,
      [LIB_ID, tz.rows[0].businessDate, BRANCH_ID],
    );
    assert.equal(kpis.rows.length, 1);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
