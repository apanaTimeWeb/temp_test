// RESPONSIBILITY: Live read-only PostgreSQL enum, column, and SQL verification for members-alumni (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerMembersAlumni live read-only PG check', () => {
  it('verifies live enums, no revision column on manager_alumni_records, and branch-scoped read SQL', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname IN (
            'manager_alumni_records_current_status_enum',
            'manager_alumni_records_deposit_settlement_status_enum',
            'manager_seat_allocation_history_status_enum'
          )
          GROUP BY t.typname ORDER BY t.typname`,
      );
      const map = new Map(enums.rows.map((r) => [r.typname, r.labels]));
      assert.deepEqual(map.get('manager_alumni_records_current_status_enum'), ['CLEARED_EXAM', 'EMPLOYED', 'HIGHER_STUDIES', 'OTHER']);
      assert.deepEqual(map.get('manager_alumni_records_deposit_settlement_status_enum'), ['HELD', 'SETTLED', 'REFUNDED', 'NONE']);
      assert.ok(map.get('manager_seat_allocation_history_status_enum')?.includes('RELEASED'));

      const cols = await client.query(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'manager_alumni_records'`,
      );
      assert.equal(cols.rows.some((r) => r.column_name === 'revision'), false);

      const rows = await client.query(
        `SELECT
          a.id, a.branch_id, a.member_id, m.name, m.phone,
          a.left_date::text AS left_date, a.duration_label, a.exam_name,
          a.current_status::text AS current_status, a.designation, a.testimonial,
          a.deposit_settlement_status::text AS deposit_settlement_status,
          COALESCE(a.deposit_amount_minor, 0)::bigint::text AS deposit_amount_minor_text,
          a.currency
         FROM public.manager_alumni_records a
         JOIN public.admin_members m
           ON m.id = a.member_id AND m.library_id = a.library_id AND m.branch_id = a.branch_id AND m.deleted_at IS NULL
        WHERE a.library_id = $1::uuid AND a.deleted_at IS NULL
        ORDER BY a.left_date DESC, a.created_at DESC, a.id DESC
        LIMIT $2::int OFFSET $3::int`,
        [ZERO_UUID, 10, 0],
      );
      assert.equal(rows.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
