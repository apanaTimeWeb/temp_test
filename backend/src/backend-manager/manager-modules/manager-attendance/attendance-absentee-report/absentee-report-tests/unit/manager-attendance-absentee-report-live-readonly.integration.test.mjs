// RESPONSIBILITY: Read-only live PostgreSQL verification of absentee report LATERAL SQL and enum casts (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';

test('manager attendance-absentee-report SQL and enum casts execute cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    const listed = await client.query(
      `SELECT
         m.id::text AS member_id, m.branch_id::text AS branch_id, m.name, m.member_code, sh.name AS shift_name,
         COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days,
         (SELECT MAX(ap.attendance_date)::text
            FROM public.manager_member_attendances ap
           WHERE ap.library_id = m.library_id AND ap.branch_id = m.branch_id AND ap.member_id = m.id
             AND ap.deleted_at IS NULL AND ap.status::text IN ('PRESENT', 'LATE')) AS last_seen,
         m.parent_phone, m.email AS parent_email,
         COALESCE(att.parent_notified, false) AS parent_notified,
         COALESCE(att.excused, false) AS excused,
         att.leave_reason, att.leave_duration
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh
         ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT a.parent_notified, a.excused, a.leave_reason, a.leave_duration
           FROM public.manager_member_attendances a
          WHERE a.library_id = m.library_id AND a.branch_id = m.branch_id AND a.member_id = m.id
            AND a.deleted_at IS NULL AND a.status::text IN ('ABSENT', 'EXCUSED')
          ORDER BY a.attendance_date DESC, a.id DESC
          LIMIT 1
       ) att ON true
      WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.deleted_at IS NULL
        AND m.status::text = 'ACTIVE' AND COALESCE(m.consecutive_absent_days, 0) >= $3::int
      ORDER BY m.consecutive_absent_days DESC, m.name ASC, m.id ASC
      LIMIT $4::int OFFSET $5::int`,
      [LIB_ID, BRANCH_ID, 1, 20, 0],
    );
    assert.ok(Array.isArray(listed.rows));

    await client.query(
      `SELECT id::text AS id, branch_id::text AS branch_id
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [LIB_ID, MEMBER_ID, BRANCH_ID],
    );
    await client.query(
      `SELECT 'ABSENT'::public.manager_member_attendances_status_enum, 'EXCUSED'::public.manager_member_attendances_status_enum, 'PRESENT'::public.manager_member_attendances_status_enum, 'LATE'::public.manager_member_attendances_status_enum`,
    );

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
