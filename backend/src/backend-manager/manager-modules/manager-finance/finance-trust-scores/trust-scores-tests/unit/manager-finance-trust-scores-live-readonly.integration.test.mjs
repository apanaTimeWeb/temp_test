// RESPONSIBILITY: Live read-only PostgreSQL enum, column, and SQL verification for finance-trust-scores (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerFinanceTrustScores live read-only PG check', () => {
  it('verifies live badge enum, no revision column, and branch-scoped read SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const enums = await client.query(
        `SELECT array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
           FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
          WHERE t.typname = 'manager_member_trust_scores_badge_enum'`,
      );
      assert.deepEqual(enums.rows[0]?.labels, ['RELIABLE', 'MODERATE', 'LOW']);

      const cols = await client.query(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'manager_member_trust_scores'`,
      );
      assert.equal(cols.rows.some((r) => r.column_name === 'revision'), false);

      const rows = await client.query(
        `SELECT
          t.id, t.branch_id AS "branchId", t.member_id AS "memberId",
          m.member_code AS "smartId", m.name AS "studentName", COALESCE(m.phone, '') AS phone,
          COALESCE(sh.name, 'Full Day') AS shift,
          t.trust_score AS "trustScore", t.total_promises AS "totalPromises",
          t.times_changed AS "timesChanged", t.fulfilled_count AS "fulfilledCount",
          t.badge::text AS badge
         FROM public.manager_member_trust_scores t
         JOIN public.admin_members m
           ON m.id = t.member_id AND m.library_id = t.library_id AND m.branch_id = t.branch_id AND m.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh
           ON sh.id = m.shift_id AND sh.library_id = t.library_id AND sh.branch_id = t.branch_id AND sh.deleted_at IS NULL
        WHERE t.library_id = $1::uuid AND t.deleted_at IS NULL
          AND t.badge = $2::public.manager_member_trust_scores_badge_enum
        ORDER BY t.trust_score DESC, m.name ASC, t.id DESC
        LIMIT $3::int OFFSET $4::int`,
        [ZERO_UUID, 'RELIABLE', 10, 0],
      );
      assert.equal(rows.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
