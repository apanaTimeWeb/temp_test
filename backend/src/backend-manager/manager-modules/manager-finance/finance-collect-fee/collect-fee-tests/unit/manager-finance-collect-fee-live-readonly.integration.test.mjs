// RESPONSIBILITY: Live read-only PostgreSQL schema, enum, and query check for finance-collect-fee (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerFinanceCollectFee live read-only PG check', () => {
  it('verifies enums, widths, and parameterized read SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname IN (
            'admin_payments_mode_enum',
            'admin_payments_status_enum',
            'admin_members_fee_status_enum',
            'admin_coupons_discount_type_enum',
            'admin_coupons_status_enum',
            'manager_member_subscriptions_status_enum'
          )
          GROUP BY t.typname ORDER BY t.typname`,
      );
      const map = new Map(enums.rows.map((r) => [r.typname, r.labels]));
      assert.deepEqual(map.get('admin_payments_mode_enum'), ['CASH', 'UPI', 'CARD', 'BANK']);
      assert.ok(map.get('admin_payments_status_enum')?.includes('PAID'));
      assert.deepEqual(map.get('admin_members_fee_status_enum'), ['PAID', 'DUE']);
      assert.deepEqual(map.get('admin_coupons_discount_type_enum'), ['FLAT', 'PERCENT']);
      assert.ok(map.get('admin_coupons_status_enum')?.includes('ACTIVE'));
      assert.ok(map.get('manager_member_subscriptions_status_enum')?.includes('ACTIVE'));

      const lookup = await client.query(
        `SELECT
          m.id, m.member_code AS "smartId", m.name, m.phone, m.branch_id AS "branchId",
          p.name AS "planName",
          COALESCE(s.name, 'General') AS "shiftName",
          COALESCE(st.seat_code, 'Unassigned') AS "seatNumber",
          m.expiry_date::text AS "validUpto",
          COALESCE(m.status::text, 'ACTIVE') AS status,
          COALESCE(m.due_fee_minor, 0)::bigint::text AS "dueFeeMinorText",
          COALESCE(m.total_paid_minor, 0)::bigint::text AS "totalPaidMinorText",
          m.currency, m.fee_status::text AS "feeStatus"
         FROM public.admin_members m
         LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
         LEFT JOIN public.admin_shifts s ON s.id = m.shift_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_seats st ON st.id = m.seat_id AND st.library_id = m.library_id AND st.branch_id = m.branch_id AND st.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL
        ORDER BY m.due_fee_minor DESC, m.name ASC, m.id ASC
        LIMIT $2::int OFFSET $3::int`,
        [ZERO_UUID, 10, 0],
      );
      assert.equal(lookup.rows.length, 0);

      const coupon = await client.query(
        `SELECT id::text AS id, code, discount_type::text AS discount_type, discount_value, currency,
                used_count, max_uses, valid_until::text AS valid_until, branch_applicability,
                status::text AS status, (valid_until < $3::date) AS is_expired
           FROM public.admin_coupons
          WHERE library_id = $1::uuid AND UPPER(BTRIM(code)) = UPPER(BTRIM($2)) AND deleted_at IS NULL
          LIMIT 1`,
        [ZERO_UUID, 'TEST', '2026-12-21'],
      );
      assert.equal(coupon.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
