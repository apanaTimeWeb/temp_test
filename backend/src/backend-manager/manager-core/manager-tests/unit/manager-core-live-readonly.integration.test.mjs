// RESPONSIBILITY: Live read-only PostgreSQL parity check for manager-core tables and navigation queries.
// FLOW: node --env-file=.env --test -> BEGIN READ ONLY -> SELECT/schema checks -> ROLLBACK

import assert from 'node:assert/strict';
import { test } from 'node:test';
import pg from 'pg';

const { Client } = pg;
const ZERO_UUID = '00000000-0000-4000-8000-000000000001';

test('manager-core live read-only PG table, migration, and navigation SQL parity check', async () => {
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
    const mig = await client.query(`SELECT name FROM public.migrations WHERE name = 'ManagerCoreIdempotencyCreateTable1796600000029'`);
    assert.equal(mig.rows.length, 1);

    const idemCols = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='manager_idempotency_keys'`);
    const colSet = new Set(idemCols.rows.map((r) => r.column_name));
    for (const c of ['cache_key', 'actor_id', 'library_id', 'branch_id', 'endpoint', 'idempotency_key', 'payload_hash', 'response_body', 'expires_at']) {
      assert.equal(colSet.has(c), true);
    }

    const notifRev = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='admin_notifications' AND column_name='revision'`);
    assert.equal(notifRev.rows.length, 1);

    const nRes = await client.query(
      `SELECT n.id::text AS id, n.title, n.message, n.category, n.priority, n.is_read, n.created_at,
              COALESCE(b.name, 'All Branches') AS branch_name
         FROM public.admin_notifications n
         LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
        WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL
        ORDER BY n.created_at DESC, n.id DESC LIMIT 20`,
      [ZERO_UUID],
    );
    assert.ok(Array.isArray(nRes.rows));
  } finally {
    await client.query('ROLLBACK');
    await client.end();
  }
});
