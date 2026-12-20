// RESPONSIBILITY: Live read-only PostgreSQL schema, enum, and SQL check for finance-payment-promises (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerFinancePaymentPromises live read-only PG check', () => {
  it('verifies manager_payment_promises enums and branch-scoped read SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname IN ('manager_payment_promises_status_enum', 'admin_payments_mode_enum', 'admin_payments_status_enum', 'admin_members_fee_status_enum')
          GROUP BY t.typname ORDER BY t.typname`,
      );
      const map = new Map(enums.rows.map((r) => [r.typname, r.labels]));
      assert.deepEqual(map.get('manager_payment_promises_status_enum'), ['PENDING', 'OVERDUE', 'FULFILLED', 'BROKEN']);
      assert.deepEqual(map.get('admin_payments_mode_enum'), ['CASH', 'UPI', 'CARD', 'BANK']);
      assert.deepEqual(map.get('admin_members_fee_status_enum'), ['PAID', 'DUE']);

      const list = await client.query(
        `SELECT
          p.id, p.branch_id AS "branchId", p.member_id AS "memberId",
          m.member_code AS "smartId", m.name AS "studentName", m.phone,
          COALESCE(p.promised_amount_minor, 0)::bigint::text AS "promisedAmountMinorText",
          p.currency, p.expected_date::text AS "expectedDate",
          (p.expected_date - $2::date)::int AS "daysUntilDue",
          p.times_changed::int AS "timesChanged",
          CASE WHEN p.status::text = 'PENDING' AND p.expected_date < $2::date THEN 'OVERDUE' ELSE p.status::text END AS status,
          p.fulfilled_date::text AS "fulfilledDate", p.notes
         FROM public.manager_payment_promises p
         JOIN public.admin_members m
           ON m.id = p.member_id AND m.library_id = p.library_id AND m.branch_id = p.branch_id AND m.deleted_at IS NULL
        WHERE p.library_id = $1::uuid AND p.status = $3::public.manager_payment_promises_status_enum AND p.deleted_at IS NULL
        ORDER BY p.expected_date ASC, p.created_at DESC, p.id ASC
        LIMIT $4::int OFFSET $5::int`,
        [ZERO_UUID, '2026-12-21', 'PENDING', 10, 0],
      );
      assert.equal(list.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
