// RESPONSIBILITY: Read-only live PostgreSQL verification of monthly history SQL queries (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';

test('manager attendance-monthly-history SQL executes cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    await client.query(
      `SELECT TO_CHAR(NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         'Asia/Kolkata'::text
       ), 'YYYY-MM') AS "businessMonth"`,
      [LIB_ID],
    );
    const members = await client.query(
      `SELECT m.id::text AS id, m.name, m.member_code, sh.name AS shift_name, s.seat_code
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh
           ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
         LEFT JOIN public.admin_seats s
           ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.deleted_at IS NULL
        ORDER BY m.name ASC, m.id ASC
        LIMIT $3::int OFFSET $4::int`,
      [LIB_ID, BRANCH_ID, 20, 0],
    );
    assert.ok(Array.isArray(members.rows));

    const logs = await client.query(
      `SELECT member_id::text AS member_id, attendance_date::text AS attendance_date,
              status::text AS status, in_time, out_time, check_in_method::text AS check_in_method
         FROM public.manager_member_attendances
        WHERE library_id = $1::uuid AND member_id = ANY($2::uuid[]) AND attendance_date BETWEEN $3::date AND $4::date
          AND deleted_at IS NULL AND branch_id = $5::uuid
        ORDER BY attendance_date ASC, id ASC`,
      [LIB_ID, [MEMBER_ID], '2026-12-01', '2026-12-31', BRANCH_ID],
    );
    assert.ok(Array.isArray(logs.rows));

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
