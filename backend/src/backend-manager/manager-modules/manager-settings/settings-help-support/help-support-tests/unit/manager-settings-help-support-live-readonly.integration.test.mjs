// RESPONSIBILITY: Live read-only PostgreSQL parity check for settings-help-support enums, widths, and queries.
// FLOW: node --env-file=.env --test -> BEGIN READ ONLY -> SELECT/enum checks -> ROLLBACK

import assert from 'node:assert/strict';
import { test } from 'node:test';
import pg from 'pg';

const { Client } = pg;
const ZERO_UUID = '00000000-0000-4000-8000-000000000001';

test('settings-help-support live read-only PG enum, width, and SQL parity check', async () => {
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
      WHERE t.typname IN ('admin_support_tickets_status_enum','admin_support_tickets_priority_enum','admin_notices_priority_enum')
      GROUP BY t.typname
    `);
    const enumMap = Object.fromEntries(enums.rows.map((r) => [r.typname, r.labels]));
    assert.equal(enumMap.admin_support_tickets_status_enum, 'OPEN,IN_PROGRESS,RESOLVED,CLOSED');
    assert.equal(enumMap.admin_support_tickets_priority_enum, 'LOW,MEDIUM,HIGH,URGENT');
    assert.equal(enumMap.admin_notices_priority_enum, 'STANDARD,URGENT,EMERGENCY');

    const subj = await client.query(`
      SELECT character_maximum_length FROM information_schema.columns
      WHERE table_schema='public' AND table_name='admin_support_tickets' AND column_name='subject'
    `);
    assert.equal(subj.rows[0].character_maximum_length, 180);

    const tRes = await client.query(
      `SELECT id, branch_id AS "branchId", COALESCE(ticket_code, '') AS "ticketCode",
              category, subject, description, replies_count AS "repliesCount",
              priority, status, created_at::text AS "createdAt"
         FROM public.admin_support_tickets
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND status = $2::public.admin_support_tickets_status_enum
        ORDER BY created_at DESC, id DESC
        LIMIT 5 OFFSET 0`,
      [ZERO_UUID, 'OPEN'],
    );
    assert.ok(Array.isArray(tRes.rows));

    const nRes = await client.query(
      `SELECT id, title, message, priority, created_at::text AS "createdAt"
         FROM public.admin_notices
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND valid_till >= $2::date
        ORDER BY created_at DESC, id DESC
        LIMIT 5 OFFSET 0`,
      [ZERO_UUID, '2026-12-21'],
    );
    assert.ok(Array.isArray(nRes.rows));
  } finally {
    await client.query('ROLLBACK');
    await client.end();
  }
});
