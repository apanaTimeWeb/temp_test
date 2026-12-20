// RESPONSIBILITY: Live read-only PostgreSQL enum and query verification for finance-renewals (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerFinanceRenewals live read-only PG check', () => {
  it('verifies live PG enums (no RELEASED member status) and branch-scoped read SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname IN (
            'admin_members_status_enum','admin_members_fee_status_enum','admin_seats_status_enum',
            'admin_payments_mode_enum','admin_payments_status_enum',
            'manager_member_subscriptions_status_enum','admin_notifications_priority_enum'
          )
          GROUP BY t.typname ORDER BY t.typname`,
      );
      const map = new Map(enums.rows.map((r) => [r.typname, r.labels]));
      assert.equal(map.get('admin_members_status_enum')?.includes('RELEASED'), false);
      assert.ok(map.get('admin_members_status_enum')?.includes('EXPIRED'));
      assert.ok(map.get('admin_seats_status_enum')?.includes('FREE'));
      assert.deepEqual(map.get('admin_payments_mode_enum'), ['CASH', 'UPI', 'CARD', 'BANK']);

      const rows = await client.query(
        `SELECT
          m.id, m.branch_id AS "branchId", m.member_code AS "smartId", m.name, m.phone,
          m.plan_id AS "planId", COALESCE(p.name, 'Standard') AS "planName",
          COALESCE(p.price_minor, 0)::bigint::text AS "planPriceMinorText",
          COALESCE(m.due_fee_minor, p.price_minor, 0)::bigint::text AS "dueFeeMinorText",
          COALESCE(sh.name, 'Full Day') AS "shiftName",
          COALESCE(s.seat_code, 'Unassigned') AS "seatCode",
          m.expiry_date::text AS "expiryDate",
          (SELECT MAX(pay.payment_date)::text FROM public.admin_payments pay
            WHERE pay.library_id = m.library_id AND pay.branch_id = m.branch_id AND pay.member_id = m.id AND pay.deleted_at IS NULL) AS "lastPaymentDate",
          (m.expiry_date - $2::date)::int AS "daysLeft",
          m.status::text AS status, (m.seat_id IS NULL) AS "isSeatReleased", m.currency
         FROM public.admin_members m
         LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.expiry_date IS NOT NULL
          AND m.expiry_date <= ($2::date + $3::int)
        ORDER BY m.expiry_date ASC, m.name ASC, m.id ASC
        LIMIT $4::int OFFSET $5::int`,
        [ZERO_UUID, '2026-12-21', 30, 10, 0],
      );
      assert.equal(rows.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
