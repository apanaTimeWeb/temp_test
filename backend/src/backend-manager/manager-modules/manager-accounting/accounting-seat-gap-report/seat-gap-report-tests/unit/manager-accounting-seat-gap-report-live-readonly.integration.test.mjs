// RESPONSIBILITY: Read-only live PostgreSQL verification of all manager seat gap report SQL queries (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import pg from 'pg';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ID = '33333333-3333-4333-8333-333333333333';

test('manager accounting-seat-gap-report SQL executes cleanly against live PostgreSQL (read-only)', async () => {
  const url = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  assert.ok(url, 'DATABASE_URL or MASTER_DATABASE_URL is required');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');

    const shifts = await client.query(
      `SELECT
          sh.id::text AS shift_id,
          sh.name AS shift_name,
          sh.branch_id::text AS branch_id,
          (sh.start_time || ' - ' || sh.end_time) AS timing,
          COALESCE(sh.capacity, 0)::int AS total_capacity,
          COUNT(m.id) FILTER (WHERE m.deleted_at IS NULL AND m.status = 'ACTIVE')::int AS occupied_seats,
          COALESCE(sh.monthly_price_minor, 0)::text AS monthly_rate_minor,
          sh.currency,
          COALESCE(sh.active, true) AS is_active
         FROM public.admin_shifts sh
         LEFT JOIN public.admin_members m
           ON m.shift_id = sh.id AND m.library_id = sh.library_id AND m.branch_id = sh.branch_id
        WHERE sh.library_id = $1::uuid AND sh.deleted_at IS NULL AND sh.branch_id = $2::uuid
        GROUP BY sh.id, sh.name, sh.branch_id, sh.start_time, sh.end_time, sh.capacity, sh.monthly_price_minor, sh.currency, sh.active
        ORDER BY sh.start_time ASC, sh.id ASC
        LIMIT $3::int OFFSET $4::int`,
      [LIB_ID, BRANCH_ID, 20, 0],
    );
    assert.ok(Array.isArray(shifts.rows));

    const leads = await client.query(
      `SELECT id::text AS id, name, phone,
              COALESCE(preferred_shift, 'Morning') AS "preferredShift",
              status, enquiry_date::text AS "enquiryDate", created_at::text AS "createdAt"
         FROM public.admin_enquiries
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND status IN ('NEW', 'VISITED', 'FOLLOW_UP') AND branch_id = $2::uuid
        ORDER BY created_at DESC, id DESC
        LIMIT $3::int OFFSET $4::int`,
      [LIB_ID, BRANCH_ID, 20, 0],
    );
    assert.ok(Array.isArray(leads.rows));

    await client.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", COALESCE(active, true) AS active
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL`,
      [LIB_ID, ID, BRANCH_ID],
    );
    await client.query(
      `SELECT id::text AS id, branch_id::text AS "branchId", status::text AS status
         FROM public.admin_seats
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND status::text NOT IN ('OCCUPIED', 'EXPIRING') AND deleted_at IS NULL`,
      [LIB_ID, ID, BRANCH_ID],
    );
    await client.query(`SELECT 'MAINTENANCE'::public.admin_seats_status_enum AS next_status`);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
