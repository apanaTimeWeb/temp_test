// RESPONSIBILITY: Live read-only PostgreSQL enum and SQL verification for members-directory (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerMembersDirectory live read-only PG check', () => {
  it('verifies live enums (no ON_LEAVE) and branch-scoped list SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname = 'admin_members_status_enum'`,
      );
      assert.equal(enums.rows[0]?.labels?.includes('ON_LEAVE'), false);
      assert.ok(enums.rows[0]?.labels?.includes('SUSPENDED'));

      const rows = await client.query(
        `SELECT
          m.id, m.branch_id, m.member_code, m.name, m.phone, m.email, m.category,
          pl.name AS plan_name, m.status::text AS status,
          m.join_date::text AS join_date, m.expiry_date::text AS expiry_date,
          s.seat_code, sh.name AS shift_name, lk.locker_code,
          m.address, m.dob::text AS dob, m.gender, m.department,
          m.parent_phone, m.parent_email, COALESCE(m.referral_points, 0)::int AS referral_points,
          ref.name AS referred_by_name, m.documents
         FROM public.admin_members m
         LEFT JOIN public.admin_membership_plans pl ON pl.id = m.plan_id AND pl.library_id = m.library_id AND pl.deleted_at IS NULL
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
         LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.branch_id = m.branch_id AND lk.deleted_at IS NULL
         LEFT JOIN public.admin_members ref ON ref.id = m.referred_by_member_id AND ref.library_id = m.library_id AND ref.branch_id = m.branch_id AND ref.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL
          AND m.status = $2::public.admin_members_status_enum
        ORDER BY m.created_at DESC, m.id DESC
        LIMIT $3::int OFFSET $4::int`,
        [ZERO_UUID, 'SUSPENDED', 10, 0],
      );
      assert.equal(rows.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
