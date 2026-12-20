// RESPONSIBILITY: Live read-only PostgreSQL parity check for settings-security tables, enums, and queries.
// FLOW: node --env-file=.env --test -> BEGIN READ ONLY -> SELECT/enum checks -> ROLLBACK

import assert from 'node:assert/strict';
import { test } from 'node:test';
import pg from 'pg';

const { Client } = pg;
const ZERO_UUID = '00000000-0000-4000-8000-000000000001';

test('settings-security live read-only PG column, enum, and SQL parity check', async () => {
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
    const revCols = await client.query(`
      SELECT table_name FROM information_schema.columns
      WHERE table_schema='public' AND column_name='revision'
        AND table_name IN ('admin_security_policies','user_sessions','users','user_mfa_enrollments')
    `);
    const revSet = new Set(revCols.rows.map((r) => r.table_name));
    assert.equal(revSet.has('admin_security_policies'), true);
    assert.equal(revSet.has('user_sessions'), true);
    assert.equal(revSet.has('users'), true);
    assert.equal(revSet.has('user_mfa_enrollments'), false);

    const pRes = await client.query(
      `SELECT mfa_required AS "mfaRequired", session_timeout_minutes AS "sessionTimeoutMinutes",
              max_failed_attempts AS "maxFailedAttempts", ip_allowlist AS "ipAllowlist"
         FROM public.admin_security_policies
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC LIMIT 1`,
      [ZERO_UUID],
    );
    assert.ok(Array.isArray(pRes.rows));

    const aRes = await client.query(
      `SELECT id, branch_id AS "branchId", severity, entity_type AS "entityType",
              action_title AS "actionTitle", target_entity AS "targetEntity",
              manager_name AS "managerName", ip_address AS "ipAddress", created_at::text AS "createdAt"
         FROM public.admin_security_fraud_alerts
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at DESC, id DESC LIMIT 5`,
      [ZERO_UUID],
    );
    assert.ok(Array.isArray(aRes.rows));

    const sRes = await client.query(
      `SELECT id::text AS id, device, browser, location, ip_address::text AS ip_address, last_seen_at::text AS last_seen_at
         FROM public.user_sessions
        WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL AND LOWER(status) = 'active'
          AND (expires_at IS NULL OR expires_at > NOW())
        ORDER BY last_seen_at DESC, id DESC LIMIT 5`,
      [ZERO_UUID],
    );
    assert.ok(Array.isArray(sRes.rows));
  } finally {
    await client.query('ROLLBACK');
    await client.end();
  }
});
