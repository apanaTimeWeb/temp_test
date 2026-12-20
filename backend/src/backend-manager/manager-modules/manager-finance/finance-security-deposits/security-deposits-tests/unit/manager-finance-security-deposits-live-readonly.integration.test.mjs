// RESPONSIBILITY: Live read-only PostgreSQL enum and query verification for finance-security-deposits (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerFinanceSecurityDeposits live read-only PG check', () => {
  it('verifies live PG enums (no PARTIAL_DEDUCTED) and branch-scoped read SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname IN ('admin_security_deposits_status_enum','admin_refunds_status_enum')
          GROUP BY t.typname ORDER BY t.typname`,
      );
      const map = new Map(enums.rows.map((r) => [r.typname, r.labels]));
      assert.deepEqual(map.get('admin_security_deposits_status_enum'), ['HELD', 'REFUNDED', 'FORFEITED']);
      assert.equal(map.get('admin_security_deposits_status_enum')?.includes('PARTIAL_DEDUCTED'), false);
      assert.ok(map.get('admin_refunds_status_enum')?.includes('PROCESSED'));

      const rows = await client.query(
        `SELECT
          d.id, d.branch_id AS "branchId", d.member_id AS "memberId",
          m.member_code AS "smartId", m.name AS "studentName",
          COALESCE(d.deposit_amount_minor, 0)::bigint::text AS "depositAmountMinorText",
          COALESCE(d.deduction_amount_minor, 0)::bigint::text AS "deductionAmountMinorText",
          d.currency, d.collected_by AS "collectedBy", d.deduction_reason AS "deductionReason",
          d.collected_date::text AS "collectedDate", d.refunded_date::text AS "refundedDate",
          d.seat_code AS "seatCode", d.status::text AS status
         FROM public.admin_security_deposits d
         JOIN public.admin_members m
           ON m.id = d.member_id
          AND m.library_id = d.library_id
          AND m.branch_id = d.branch_id
          AND m.deleted_at IS NULL
        WHERE d.library_id = $1::uuid AND d.deleted_at IS NULL
          AND d.status = $2::public.admin_security_deposits_status_enum
        ORDER BY d.created_at DESC, d.id DESC
        LIMIT $3::int OFFSET $4::int`,
        [ZERO_UUID, 'HELD', 10, 0],
      );
      assert.equal(rows.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
