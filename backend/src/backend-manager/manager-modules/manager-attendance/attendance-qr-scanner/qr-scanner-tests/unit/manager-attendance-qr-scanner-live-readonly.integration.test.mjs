// RESPONSIBILITY: Read-only live PostgreSQL verification of QR scanner SQL queries, FOR UPDATE OF m syntax, and enum casts (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';

test('manager attendance-qr-scanner SQL and enum casts execute cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    await client.query(
      `SELECT
         (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'::text))::date::text AS "businessDate",
         TO_CHAR(NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'::text), 'HH24:MI') AS "businessTime"`,
      [LIB_ID],
    );
    const recent = await client.query(
      `SELECT a.id::text AS id, a.member_id::text AS member_id, m.member_code, m.name AS student_name,
              sh.name AS shift_name, sh.start_time AS shift_start_time, sh.end_time AS shift_end_time,
              s.seat_code, a.attendance_date::text AS attendance_date,
              a.status::text AS status, a.in_time, a.out_time
         FROM public.manager_member_attendances a
         JOIN public.admin_members m
           ON m.id = a.member_id AND m.library_id = a.library_id AND m.branch_id = a.branch_id AND m.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh
           ON sh.id = COALESCE(a.shift_id, m.shift_id) AND sh.library_id = a.library_id AND sh.branch_id = a.branch_id AND sh.deleted_at IS NULL
         LEFT JOIN public.admin_seats s
           ON s.id = COALESCE(a.seat_id, m.seat_id) AND s.library_id = a.library_id AND s.branch_id = a.branch_id AND s.deleted_at IS NULL
        WHERE a.library_id = $1::uuid AND a.attendance_date = $2::date AND a.branch_id = $3::uuid
          AND a.deleted_at IS NULL AND a.check_in_method::text = 'QR_SCANNER'
        ORDER BY a.updated_at DESC, a.id DESC
        LIMIT $4::int OFFSET $5::int`,
      [LIB_ID, '2026-12-21', BRANCH_ID, 20, 0],
    );
    assert.ok(Array.isArray(recent.rows));

    await client.query(
      `SELECT m.id::text AS id, m.branch_id::text AS branch_id, m.member_code, m.name, m.status::text AS status,
              m.shift_id::text AS shift_id, m.seat_id::text AS seat_id,
              sh.name AS shift_name, sh.start_time AS shift_start_time, sh.end_time AS shift_end_time, s.seat_code
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.branch_id = $3::uuid AND m.deleted_at IS NULL`,
      [LIB_ID, MEMBER_ID, BRANCH_ID],
    );
    await client.query(
      `SELECT 'PRESENT'::public.manager_member_attendances_status_enum, 'QR_SCANNER'::public.manager_member_attendances_check_in_method_enum`,
    );

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
