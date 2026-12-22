// RESPONSIBILITY: Read-only live PostgreSQL verification of manager communication-complaints SQL and enum casts (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

test('manager communication-complaints SQL and enum casts execute cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    const listed = await client.query(
      `SELECT
         c.id::text AS id, c.branch_id::text AS "branchId",
         CASE WHEN c.anonymous THEN NULL ELSE c.member_id::text END AS "memberId",
         CASE WHEN c.anonymous THEN 'Anonymous' ELSE COALESCE(m.name, c.student_name) END AS "studentName",
         CASE WHEN c.anonymous THEN NULL ELSE m.member_code END AS "smartId",
         c.anonymous, c.subject, c.description, c.status::text AS status, c.priority::text AS priority,
         c.category, c.is_escalated_to_hq AS "isEscalatedToHq", c.seat_number AS "seatNumber",
         CASE WHEN c.anonymous THEN NULL ELSE c.student_phone END AS "studentPhone",
         c.resolved_by AS "resolvedBy", c.resolved_date::text AS "resolvedDate",
         c.resolved_note AS "resolvedNote", c.created_at::text AS "createdAt"
       FROM public.admin_complaints c
       LEFT JOIN public.admin_members m
         ON m.id = c.member_id AND m.library_id = c.library_id AND m.branch_id = c.branch_id AND m.deleted_at IS NULL
      WHERE c.library_id = $1::uuid AND c.branch_id = $2::uuid AND c.is_escalated_to_hq = true AND c.deleted_at IS NULL
      ORDER BY c.created_at DESC, c.id DESC
      LIMIT $3::int OFFSET $4::int`,
      [LIB_ID, BRANCH_ID, 20, 0],
    );
    assert.ok(Array.isArray(listed.rows));

    await client.query(
      `SELECT m.id::text AS id, m.member_code AS "memberCode", m.name, m.phone,
              s.seat_code AS "seatCode", sh.name AS "shiftName", m.status::text AS status
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.deleted_at IS NULL
        ORDER BY m.name ASC, m.id ASC
        LIMIT 200`,
      [LIB_ID, BRANCH_ID],
    );
    await client.query(
      `SELECT 'OPEN'::public.admin_complaints_status_enum, 'IN_PROGRESS'::public.admin_complaints_status_enum, 'RESOLVED'::public.admin_complaints_status_enum`,
    );
    await client.query(
      `SELECT 'LOW'::public.admin_complaints_priority_enum, 'MEDIUM'::public.admin_complaints_priority_enum, 'HIGH'::public.admin_complaints_priority_enum, 'URGENT'::public.admin_complaints_priority_enum`,
    );

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
