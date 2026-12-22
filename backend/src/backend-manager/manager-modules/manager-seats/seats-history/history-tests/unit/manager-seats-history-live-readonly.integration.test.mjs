// RESPONSIBILITY: Live read-only PostgreSQL enum and SQL check for seats-history (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerSeatsHistory live read-only PG check', () => {
  it('verifies live enum, no revision column, and branch-scoped history SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const cols = await client.query(
        `SELECT column_name, udt_name FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'manager_seat_allocation_history'`,
      );
      const colMap = new Map(cols.rows.map((r) => [r.column_name, r.udt_name]));
      assert.equal(colMap.get('status'), 'manager_seat_allocation_history_status_enum');
      assert.equal(colMap.has('revision'), false);

      const res = await client.query(
        `SELECT h.id, s.seat_code, h.member_id, m.name AS member_name, m.member_code,
                COALESCE(sh.name, 'Full Day') AS shift_name,
                h.occupied_from::text AS occupied_from, h.occupied_till::text AS occupied_till,
                h.duration_days, h.reason, h.status::text AS status
           FROM public.manager_seat_allocation_history h
           JOIN public.admin_seats s ON s.id = h.seat_id AND s.library_id = h.library_id AND s.branch_id = h.branch_id AND s.deleted_at IS NULL
           JOIN public.admin_members m ON m.id = h.member_id AND m.library_id = h.library_id AND m.branch_id = h.branch_id AND m.deleted_at IS NULL
           LEFT JOIN public.admin_shifts sh ON sh.id = h.shift_id AND sh.library_id = h.library_id AND sh.branch_id = h.branch_id AND sh.deleted_at IS NULL
          WHERE h.library_id = $1::uuid AND h.branch_id = $2::uuid
            AND h.status = $3::public.manager_seat_allocation_history_status_enum
            AND h.deleted_at IS NULL
          ORDER BY h.occupied_from DESC, h.created_at DESC, h.id DESC
          LIMIT $4::int OFFSET $5::int`,
        [ZERO_UUID, ZERO_UUID, 'ACTIVE', 10, 0],
      );
      assert.equal(res.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
