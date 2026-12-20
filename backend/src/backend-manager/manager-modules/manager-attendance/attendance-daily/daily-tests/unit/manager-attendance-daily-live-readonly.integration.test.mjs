// RESPONSIBILITY: Read-only live PostgreSQL verification of all manager attendance-daily SQL queries and enum casts (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';

test('manager attendance-daily SQL and enum casts execute cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    const listed = await client.query(
      `SELECT
         COALESCE(a.id, m.id)::text AS id, m.branch_id::text AS branch_id, m.id::text AS member_id,
         m.member_code, m.name AS student_name, sh.name AS shift_name, sh.end_time AS shift_end, s.seat_code,
         COALESCE(a.attendance_date::text, $2::text) AS attendance_date,
         COALESCE(a.status::text, 'NOT_MARKED') AS status,
         a.in_time, a.out_time, a.check_in_method::text AS check_in_method,
         COALESCE(a.is_overstay, false) AS is_overstay, COALESCE(a.overstay_minutes, 0)::int AS overstay_minutes,
         COALESCE(a.excused, false) AS excused, a.leave_reason, m.phone,
         COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days
       FROM public.admin_members m
       LEFT JOIN public.manager_member_attendances a
         ON a.library_id = m.library_id AND a.branch_id = m.branch_id
        AND a.member_id = m.id AND a.attendance_date = $2::date AND a.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh
         ON sh.id = COALESCE(a.shift_id, m.shift_id) AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s
         ON s.id = COALESCE(a.seat_id, m.seat_id) AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.branch_id = $3::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'
      ORDER BY m.name ASC, m.id ASC
      LIMIT $4::int OFFSET $5::int`,
      [LIB_ID, '2026-12-21', BRANCH_ID, 20, 0],
    );
    assert.ok(Array.isArray(listed.rows));

    await client.query(
      `SELECT id::text AS id, status::text AS status, excused
         FROM public.manager_member_attendances
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND attendance_date = $4::date AND deleted_at IS NULL`,
      [LIB_ID, BRANCH_ID, MEMBER_ID, '2026-12-21'],
    );
    await client.query(
      `SELECT
         (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'::text))::date::text AS "businessDate",
         TO_CHAR(NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'::text), 'HH24:MI') AS "businessTime"`,
      [LIB_ID],
    );
    await client.query(
      `SELECT 'PRESENT'::public.manager_member_attendances_status_enum, 'ABSENT'::public.manager_member_attendances_status_enum, 'LATE'::public.manager_member_attendances_status_enum, 'EXCUSED'::public.manager_member_attendances_status_enum`,
    );
    await client.query(
      `SELECT 'MANUAL'::public.manager_member_attendances_check_in_method_enum, 'QR_SCANNER'::public.manager_member_attendances_check_in_method_enum, 'BIOMETRIC'::public.manager_member_attendances_check_in_method_enum`,
    );

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
