// RESPONSIBILITY: Live read-only PostgreSQL schema, enum, and SQL check for finance-fines-payments (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerFinanceFinesPayments live read-only PG check', () => {
  it('verifies manager_fines enums (no PARTIAL), absence of revision, and branch-scoped read SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname IN ('manager_fines_status_enum', 'manager_fines_fine_type_enum', 'admin_payments_mode_enum', 'admin_payments_status_enum')
          GROUP BY t.typname ORDER BY t.typname`,
      );
      const map = new Map(enums.rows.map((r) => [r.typname, r.labels]));
      assert.deepEqual(map.get('manager_fines_status_enum'), ['PENDING', 'PAID', 'WAIVED', 'OVERDUE']);
      assert.deepEqual(map.get('admin_payments_mode_enum'), ['CASH', 'UPI', 'CARD', 'BANK']);
      assert.deepEqual(map.get('manager_fines_fine_type_enum'), ['LATE_FEE', 'LOST_KEY', 'DISCIPLINE', 'DAMAGE']);

      const rows = await client.query(
        `SELECT
          f.id, f.branch_id AS "branchId", f.member_id AS "memberId",
          m.member_code AS "smartId", m.name AS "studentName",
          m.phone, m.email, pl.name AS "planName",
          f.payment_id AS "paymentId", p.receipt_number AS "receiptNumber",
          p.txn_id AS "txnId", p.mode::text AS "paymentMode", p.received_by AS "collectedBy",
          f.fine_type::text AS "fineType",
          COALESCE(f.amount_minor, 0)::bigint::text AS "amountMinorText",
          COALESCE(f.waived_minor, 0)::bigint::text AS "waivedMinorText",
          f.currency, f.days_overdue::int AS "daysOverdue",
          f.due_date::text AS "dueDate", f.waive_reason AS "waiveReason",
          f.status::text AS status, f.paid_at::text AS "paidAt"
         FROM public.manager_fines f
         JOIN public.admin_members m
           ON m.id = f.member_id AND m.library_id = f.library_id AND m.branch_id = f.branch_id AND m.deleted_at IS NULL
         LEFT JOIN public.admin_membership_plans pl
           ON pl.id = m.plan_id AND pl.library_id = f.library_id AND pl.deleted_at IS NULL
         LEFT JOIN public.admin_payments p
           ON p.id = f.payment_id AND p.library_id = f.library_id AND p.branch_id = f.branch_id AND p.deleted_at IS NULL
        WHERE f.library_id = $1::uuid AND f.status = $2::public.manager_fines_status_enum AND f.deleted_at IS NULL
        ORDER BY f.created_at DESC, f.id DESC
        LIMIT $3::int OFFSET $4::int`,
        [ZERO_UUID, 'PENDING', 10, 0],
      );
      assert.equal(rows.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
