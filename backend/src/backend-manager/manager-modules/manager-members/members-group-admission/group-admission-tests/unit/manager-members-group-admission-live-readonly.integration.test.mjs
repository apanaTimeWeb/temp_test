// RESPONSIBILITY: Live read-only PostgreSQL enum, revision, and SQL check for members-group-admission (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerMembersGroupAdmission live read-only PG check', () => {
  it('verifies live enums, revision columns, and exact branch-scoped SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const cols = await client.query(
        `SELECT table_name, column_name, udt_name
           FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name IN ('manager_admission_groups', 'admin_seats', 'admin_lockers', 'admin_payments', 'manager_seat_allocation_history', 'manager_member_subscriptions')`,
      );
      const colMap = new Map(cols.rows.map((r) => [`${r.table_name}.${r.column_name}`, r.udt_name]));
      assert.equal(colMap.get('manager_admission_groups.status'), 'manager_admission_groups_status_enum');
      assert.equal(colMap.has('manager_admission_groups.revision'), false);
      assert.equal(colMap.has('manager_seat_allocation_history.revision'), false);
      assert.equal(colMap.has('manager_member_subscriptions.revision'), false);
      assert.equal(colMap.get('admin_seats.revision'), 'int4');
      assert.equal(colMap.get('admin_lockers.revision'), 'int4');
      assert.equal(colMap.get('admin_payments.mode'), 'admin_payments_mode_enum');

      const listRes = await client.query(
        `SELECT g.id, g.branch_id, g.group_name, g.organization_name, g.coordinator_name, g.coordinator_phone,
                g.plan_id, g.member_count, g.discount_minor::text, g.total_fee_minor::text, g.currency, g.status::text AS status,
                g.created_at::text,
                (SELECT sh.name
                   FROM public.admin_members am
                   JOIN public.admin_shifts sh
                     ON sh.id = am.shift_id AND sh.library_id = g.library_id
                    AND sh.branch_id = g.branch_id AND sh.deleted_at IS NULL
                  WHERE am.library_id = g.library_id AND am.branch_id = g.branch_id
                    AND am.admission_group_id = g.id AND am.deleted_at IS NULL
                  ORDER BY am.created_at ASC, am.id ASC LIMIT 1) AS shift_name
           FROM public.manager_admission_groups g
          WHERE g.library_id = $1::uuid AND g.branch_id = $2::uuid AND g.deleted_at IS NULL
          ORDER BY g.created_at DESC, g.id DESC
          LIMIT $3::int OFFSET $4::int`,
        [ZERO_UUID, ZERO_UUID, 10, 0],
      );
      assert.equal(listRes.rows.length, 0);

      const plans = await client.query(
        `SELECT id, name, price_minor::bigint::text AS "priceMinor"
           FROM public.admin_membership_plans
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND status = 'ACTIVE'::public.admin_membership_plans_status_enum
          ORDER BY price_minor ASC, id ASC LIMIT 100`,
        [ZERO_UUID],
      );
      assert.equal(plans.rows.length, 0);

      const seats = await client.query(
        `SELECT id, seat_code AS "seatCode", status::text AS status
           FROM public.admin_seats
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
            AND status = 'FREE'::public.admin_seats_status_enum
          ORDER BY seat_code ASC, id ASC LIMIT 100`,
        [ZERO_UUID, ZERO_UUID],
      );
      assert.equal(seats.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
