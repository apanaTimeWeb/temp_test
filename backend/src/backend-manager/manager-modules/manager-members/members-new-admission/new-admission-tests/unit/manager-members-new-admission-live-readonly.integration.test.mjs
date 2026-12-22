// RESPONSIBILITY: Live read-only PostgreSQL enum, width, and options SQL check for members-new-admission (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerMembersNewAdmission live read-only PG check', () => {
  it('verifies live widths (gender<=24, department<=80), enums, revision flags, and options SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const cols = await client.query(
        `SELECT table_name, column_name, udt_name, character_maximum_length
           FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name IN ('admin_members', 'admin_coupons', 'admin_security_deposits', 'manager_payment_promises', 'admin_enquiries')`,
      );
      const colMap = new Map(cols.rows.map((r) => [`${r.table_name}.${r.column_name}`, r]));
      assert.equal(colMap.get('admin_members.gender')?.character_maximum_length, 24);
      assert.equal(colMap.get('admin_members.department')?.character_maximum_length, 80);
      assert.equal(colMap.get('admin_coupons.status')?.udt_name, 'admin_coupons_status_enum');
      assert.equal(colMap.get('admin_security_deposits.status')?.udt_name, 'admin_security_deposits_status_enum');
      assert.equal(colMap.get('manager_payment_promises.status')?.udt_name, 'manager_payment_promises_status_enum');
      assert.equal(colMap.has('manager_payment_promises.revision'), false);
      assert.equal(colMap.get('admin_enquiries.revision')?.udt_name, 'int4');

      const plans = await client.query(
        `SELECT id, price_minor::bigint::text AS "priceMinor", duration_days AS "durationDays",
                COALESCE(duration_label, '') AS "durationLabel", name
           FROM public.admin_membership_plans
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND status = 'ACTIVE'::public.admin_membership_plans_status_enum
          ORDER BY price_minor ASC, id ASC LIMIT 100`,
        [ZERO_UUID],
      );
      assert.equal(plans.rows.length, 0);

      const coupon = await client.query(
        `SELECT id::text AS id, discount_type::text AS discount_type, status::text AS status,
                (valid_until < $3::date) AS is_expired
           FROM public.admin_coupons
          WHERE library_id = $1::uuid AND UPPER(BTRIM(code)) = UPPER(BTRIM($2)) AND deleted_at IS NULL LIMIT 1`,
        [ZERO_UUID, 'TEST', '2026-12-21'],
      );
      assert.equal(coupon.rows.length, 0);

      const policy = await client.query(
        `SELECT monthly_rent_minor::bigint::text AS "monthlyRentMinor",
                security_deposit_minor::bigint::text AS "securityDepositMinor"
           FROM public.admin_locker_policies
          WHERE library_id = $1::uuid AND (branch_id = $2::uuid OR branch_id IS NULL) AND deleted_at IS NULL
          ORDER BY CASE WHEN branch_id = $2::uuid THEN 0 ELSE 1 END ASC, id ASC LIMIT 1`,
        [ZERO_UUID, ZERO_UUID],
      );
      assert.equal(policy.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
