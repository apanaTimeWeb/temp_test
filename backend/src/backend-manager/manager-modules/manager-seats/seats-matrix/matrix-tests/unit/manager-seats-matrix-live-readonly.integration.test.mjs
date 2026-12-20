// RESPONSIBILITY: Live read-only PostgreSQL parity check for manager seats-matrix queries and enums.
// FLOW: node --env-file=.env --test -> BEGIN READ ONLY -> SELECT/enum checks -> ROLLBACK

import assert from 'node:assert/strict';
import { test } from 'node:test';
import pg from 'pg';

const { Client } = pg;
const ZERO_UUID = '00000000-0000-4000-8000-000000000001';

test('seats-matrix live read-only PG enum, column, and SQL parity check', async () => {
  const client = new Client({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || process.env.DB_DATABASE,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });
  await client.connect();
  await client.query('BEGIN READ ONLY');
  try {
    const enums = await client.query(`
      SELECT t.typname, string_agg(e.enumlabel, ',' ORDER BY e.enumsortorder) AS labels
      FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
      WHERE t.typname IN ('admin_seats_status_enum','admin_members_status_enum','manager_seat_allocation_history_status_enum')
      GROUP BY t.typname
    `);
    const enumMap = Object.fromEntries(enums.rows.map((r) => [r.typname, r.labels]));
    assert.equal(enumMap.manager_seat_allocation_history_status_enum, 'ACTIVE,COMPLETED,RELEASED');
    assert.equal(enumMap.manager_seat_allocation_history_status_enum.includes('TRANSFERRED'), false);
    assert.ok(enumMap.admin_seats_status_enum.includes('FREE'));
    assert.ok(enumMap.admin_seats_status_enum.includes('OCCUPIED'));
    assert.ok(enumMap.admin_seats_status_enum.includes('MAINTENANCE'));

    const q1 = await client.query(
      `SELECT s.id AS uuid, s.seat_code, s.status, s.zone_label, m.name AS student_name,
              m.gender AS student_gender, m.member_code AS smart_id, sh.name AS shift_name,
              m.expiry_date::text AS expiry_date,
              (m.expiry_date IS NOT NULL AND m.expiry_date BETWEEN $2::date AND ($2::date + INTERVAL '3 days')::date) AS is_expiring
         FROM public.admin_seats s
         LEFT JOIN public.admin_members m
           ON m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.seat_id = s.id AND m.deleted_at IS NULL AND m.status = 'ACTIVE'::public.admin_members_status_enum
         LEFT JOIN public.admin_shifts sh
           ON sh.id = COALESCE(m.shift_id, s.shift_id) AND sh.library_id = s.library_id AND sh.branch_id = s.branch_id AND sh.deleted_at IS NULL
        WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
        ORDER BY s.seat_code ASC, s.id ASC
        LIMIT 5 OFFSET 0`,
      [ZERO_UUID, '2026-12-21'],
    );
    assert.ok(Array.isArray(q1.rows));

    const q2 = await client.query(
      `SELECT m.id, m.name AS student_name, m.member_code AS smart_id, s.seat_code AS seat_no,
              COALESCE(sh.name, 'Full Day') AS shift_name, lk.locker_code AS locker_no,
              COALESCE(m.join_date, $2::date)::text AS valid_from, m.expiry_date::text AS valid_till,
              GREATEST(0, COALESCE((m.expiry_date - $2::date)::int, 0)) AS days_left, m.status AS member_status
         FROM public.admin_members m
         JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
         LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.library_id = m.library_id AND lk.branch_id = m.branch_id AND lk.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.seat_id IS NOT NULL
        ORDER BY s.seat_code ASC, m.id ASC
        LIMIT 5 OFFSET 0`,
      [ZERO_UUID, '2026-12-21'],
    );
    assert.ok(Array.isArray(q2.rows));

    const reasonCol = await client.query(`
      SELECT character_maximum_length FROM information_schema.columns
      WHERE table_schema='public' AND table_name='manager_seat_allocation_history' AND column_name='reason'
    `);
    assert.equal(reasonCol.rows[0].character_maximum_length, 120);
  } finally {
    await client.query('ROLLBACK');
    await client.end();
  }
});
