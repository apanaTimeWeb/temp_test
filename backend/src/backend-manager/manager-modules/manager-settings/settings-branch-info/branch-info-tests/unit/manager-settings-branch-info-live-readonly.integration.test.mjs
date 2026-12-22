// RESPONSIBILITY: Live read-only PostgreSQL parity check for settings-branch-info queries and column widths.
// FLOW: node --env-file=.env --test -> BEGIN READ ONLY -> SELECT/metadata checks -> ROLLBACK

import assert from 'node:assert/strict';
import { test } from 'node:test';
import pg from 'pg';

const { Client } = pg;
const ZERO_UUID = '00000000-0000-4000-8000-000000000001';

test('settings-branch-info live read-only PG column widths and SQL parity check', async () => {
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
    const widths = await client.query(`
      SELECT column_name, character_maximum_length
      FROM information_schema.columns
      WHERE table_schema='public' AND table_name='admin_branch_settings'
        AND column_name IN ('wifi_password','wifi_ssid','wifi_frequency','support_email','timing_label','support_phone','wifi_security')
    `);
    const map = Object.fromEntries(widths.rows.map((r) => [r.column_name, r.character_maximum_length]));
    assert.equal(map.wifi_password, 120);
    assert.equal(map.wifi_ssid, 120);
    assert.equal(map.wifi_frequency, 80);
    assert.equal(map.support_email, 254);

    const res = await client.query(
      `SELECT bs.id, bs.branch_id AS "branchId", b.name AS "branchName", b.code AS "branchCode",
              b.city, b.address, b.phone, b.email, b.logo_url AS "libraryLogo",
              bs.manager_name AS "managerName", bs.timing_label AS "timingLabel",
              COALESCE(NULLIF(bs.timing_label, ''), b.working_hours) AS "workingHours",
              COALESCE(NULLIF(bs.total_capacity, 0), b.capacity, 0) AS "totalCapacity",
              bs.total_floors AS "totalFloors", b.shifts_count AS "shiftsCount",
              COALESCE(NULLIF(bs.establishment_date, ''), b.opening_date::text) AS "establishmentDate",
              (COALESCE(bs.created_at, b.created_at) AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), $2))::date::text AS "profileCreatedDate",
              (GREATEST(bs.updated_at, b.updated_at) AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), $2))::date::text AS "lastUpdatedDate",
              COALESCE(NULLIF(BTRIM(l.timezone), ''), $2) AS timezone,
              bs.library_type AS "libraryType", bs.support_phone AS "supportPhone",
              bs.support_email AS "supportEmail", bs.wifi_ssid AS "wifiSsid",
              bs.wifi_password AS "wifiPassword", bs.wifi_security AS "wifiSecurity",
              bs.wifi_frequency AS "wifiFrequency", bs.wifi_instructions AS "wifiInstructions",
              bs.status
         FROM public.admin_branch_settings bs
         JOIN public.branches b ON b.id = bs.branch_id AND b.library_id = bs.library_id AND b.deleted_at IS NULL
         LEFT JOIN public.libraries l ON l.id = bs.library_id AND l.deleted_at IS NULL
        WHERE bs.library_id = $1::uuid AND bs.deleted_at IS NULL
        ORDER BY bs.created_at ASC, bs.id ASC
        LIMIT 1`,
      [ZERO_UUID, 'Asia/Kolkata'],
    );
    assert.ok(Array.isArray(res.rows));
  } finally {
    await client.query('ROLLBACK');
    await client.end();
  }
});
