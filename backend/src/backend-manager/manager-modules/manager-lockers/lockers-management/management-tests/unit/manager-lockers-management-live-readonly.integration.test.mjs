// RESPONSIBILITY: Live read-only PostgreSQL enum and SQL verification for lockers-management (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerLockersManagement live read-only PG check', () => {
  it('verifies live enums (no UNPAID fine status) and branch-scoped list SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname IN ('admin_lockers_status_enum','manager_fines_status_enum','manager_fines_fine_type_enum','admin_security_deposits_status_enum')
          GROUP BY t.typname ORDER BY t.typname`,
      );
      const map = new Map(enums.rows.map((r) => [r.typname, r.labels]));
      assert.deepEqual(map.get('admin_lockers_status_enum'), ['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN']);
      assert.equal(map.get('manager_fines_status_enum')?.includes('UNPAID'), false);
      assert.ok(map.get('manager_fines_status_enum')?.includes('PENDING'));
      assert.ok(map.get('manager_fines_fine_type_enum')?.includes('LOST_KEY'));

      const rows = await client.query(
        `SELECT
          l.id AS uuid, l.branch_id, l.locker_code, l.status::text AS status,
          m.name AS student_name, m.member_code AS smart_id,
          COALESCE(s.seat_code, l.seat_number) AS seat_number,
          l.key_number, l.allotted_date::text AS allotted_date, l.expiry_date::text AS expiry_date,
          l.lost_key_reported, COALESCE(l.lost_key_fine_minor, 0)::bigint::text AS lost_key_fine_minor_text
         FROM public.admin_lockers l
         LEFT JOIN public.admin_members m
           ON m.id = l.allotted_member_id AND m.library_id = l.library_id AND m.branch_id = l.branch_id AND m.deleted_at IS NULL
         LEFT JOIN public.admin_seats s
           ON s.id = m.seat_id AND s.library_id = l.library_id AND s.branch_id = l.branch_id AND s.deleted_at IS NULL
        WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL
          AND l.status = $2::public.admin_lockers_status_enum
        ORDER BY l.locker_code ASC, l.id ASC
        LIMIT $3::int OFFSET $4::int`,
        [ZERO_UUID, 'FREE', 10, 0],
      );
      assert.equal(rows.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
