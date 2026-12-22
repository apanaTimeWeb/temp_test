// RESPONSIBILITY: Live read-only PostgreSQL schema and SQL verification for members-enquiries (ROLLBACK always).
// FLOW: node --env-file=.env --test -> live PostgreSQL (BEGIN READ ONLY)

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import pg from 'pg';

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('ManagerMembersEnquiries live read-only PG check', () => {
  it('verifies live columns (status varchar, revision int4) and exact list/follow-up/branch SQL under BEGIN READ ONLY', async () => {
    assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query('BEGIN READ ONLY');

      const cols = await client.query(
        `SELECT table_name, column_name, udt_name, character_maximum_length
           FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name IN ('admin_enquiries', 'admin_enquiry_follow_ups')`,
      );
      const colMap = new Map(cols.rows.map((r) => [`${r.table_name}.${r.column_name}`, r]));
      assert.equal(colMap.get('admin_enquiries.status')?.udt_name, 'varchar');
      assert.equal(colMap.get('admin_enquiries.revision')?.udt_name, 'int4');
      assert.equal(colMap.get('admin_enquiry_follow_ups.revision')?.udt_name, 'int4');

      const enq = await client.query(
        `SELECT id, branch_id, name, phone, preferred_shift, source, handled_by,
                status, lost_reason, notes, enquiry_date::text AS enquiry_date,
                converted_member_id, created_at::text AS created_at
           FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND branch_id = $2::uuid
            AND status = $3 AND deleted_at IS NULL
          ORDER BY created_at DESC, id DESC
          LIMIT $4::int OFFSET $5::int`,
        [ZERO_UUID, ZERO_UUID, 'NEW', 10, 0],
      );
      assert.equal(enq.rows.length, 0);

      const fu = await client.query(
        `SELECT id, enquiry_id, follow_up_date::text AS follow_up_date,
                COALESCE(TO_CHAR(created_at, 'HH12:MI AM'), '-') AS time_label,
                by_staff_name, remark
           FROM public.admin_enquiry_follow_ups
          WHERE library_id = $1::uuid AND branch_id = $2::uuid
            AND enquiry_id = ANY($3::uuid[]) AND deleted_at IS NULL
          ORDER BY follow_up_date DESC, created_at DESC, id DESC`,
        [ZERO_UUID, ZERO_UUID, [ZERO_UUID]],
      );
      assert.equal(fu.rows.length, 0);

      const branchCtx = await client.query(
        `SELECT branch_id AS "branchId"
           FROM public.admin_branch_settings
          WHERE library_id = $1::uuid AND deleted_at IS NULL
          ORDER BY created_at ASC, branch_id ASC
          LIMIT 1`,
        [ZERO_UUID],
      );
      assert.equal(branchCtx.rows.length, 0);

      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  });
});
