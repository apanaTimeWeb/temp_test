// RESPONSIBILITY: Live read-only PostgreSQL enum, column, and SQL verification for finance-subscriptions (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerFinanceSubscriptions live read-only PG check', () => {
  it('verifies live PG enums, no revision column on subscriptions, and branch-scoped list SQL', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname IN ('manager_member_subscriptions_status_enum','admin_payments_mode_enum')
          GROUP BY t.typname ORDER BY t.typname`,
      );
      const map = new Map(enums.rows.map((r) => [r.typname, r.labels]));
      assert.deepEqual(map.get('manager_member_subscriptions_status_enum'), ['ACTIVE', 'EXPIRED', 'SUSPENDED', 'CANCELLED']);
      assert.deepEqual(map.get('admin_payments_mode_enum'), ['CASH', 'UPI', 'CARD', 'BANK']);

      const cols = await client.query(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'manager_member_subscriptions'`,
      );
      assert.equal(cols.rows.some((r) => r.column_name === 'revision'), false);

      const rows = await client.query(
        `SELECT
          sub.id, sub.branch_id AS "branchId", sub.member_id AS "memberId",
          m.member_code AS "smartId", m.name AS "studentName",
          sub.plan_id AS "planId", COALESCE(p.name, 'Standard') AS "planName",
          COALESCE(sh.name, 'Full Day') AS "shiftName",
          sub.start_date::text AS "startDate", sub.end_date::text AS "endDate",
          COALESCE(sub.base_amount_minor, 0)::bigint::text AS "baseAmountMinorText",
          COALESCE(sub.discount_minor, 0)::bigint::text AS "discountMinorText",
          COALESCE(sub.total_amount_minor, 0)::bigint::text AS "totalAmountMinorText",
          COALESCE(sub.paid_amount_minor, 0)::bigint::text AS "paidAmountMinorText",
          COALESCE(sub.due_amount_minor, 0)::bigint::text AS "dueAmountMinorText",
          sub.currency, sub.status::text AS status
         FROM public.manager_member_subscriptions sub
         JOIN public.admin_members m
           ON m.id = sub.member_id AND m.library_id = sub.library_id AND m.branch_id = sub.branch_id AND m.deleted_at IS NULL
         LEFT JOIN public.admin_membership_plans p
           ON p.id = sub.plan_id AND p.library_id = sub.library_id AND p.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh
           ON sh.id = sub.shift_id AND sh.library_id = sub.library_id AND sh.branch_id = sub.branch_id AND sh.deleted_at IS NULL
        WHERE sub.library_id = $1::uuid AND sub.deleted_at IS NULL
          AND sub.status = $2::public.manager_member_subscriptions_status_enum
        ORDER BY sub.start_date DESC, sub.created_at DESC, sub.id DESC
        LIMIT $3::int OFFSET $4::int`,
        [ZERO_UUID, 'ACTIVE', 10, 0],
      );
      assert.equal(rows.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
