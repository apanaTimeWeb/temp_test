// RESPONSIBILITY: Read-only live PostgreSQL integration test verifying Unit 09 schema and SELECT query parity.
// FLOW: node --test -> BEGIN READ ONLY -> information_schema + findAllAsync query -> ROLLBACK

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../../../../../../..');

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL.trim();
  const content = fs.readFileSync(path.join(backendRoot, '.env'), 'utf8');
  const match = content.match(/^DATABASE_URL=(.+)$/m);
  if (!match) throw new Error('DATABASE_URL missing from backend/.env');
  return match[1].trim();
}

test('communication-notices live PostgreSQL read-only schema and query parity', async () => {
  const pg = require(path.join(backendRoot, 'node_modules/pg'));
  const client = new pg.Client({ connectionString: loadDatabaseUrl() });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    const colRes = await client.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'superadmin_communication_notices_records'`,
    );
    const cols = new Set(colRes.rows.map((r) => r.column_name));
    for (const required of ['id', 'title', 'message', 'valid_till', 'target_libraries_count', 'status', 'posted_by', 'created_at', 'last_broadcast_at', 'updated_at', 'deleted_at']) {
      assert.ok(cols.has(required), `Missing required column: ${required}`);
    }

    const res = await client.query(
      `SELECT id, title, message, valid_till, target_libraries_count, status, posted_by, created_at, last_broadcast_at
       FROM public.superadmin_communication_notices_records
       WHERE deleted_at IS NULL
       ORDER BY updated_at DESC, id DESC
       LIMIT 200`,
    );
    assert.ok(Array.isArray(res.rows));
    for (const row of res.rows) {
      assert.equal(typeof row.id, 'string');
      assert.equal(typeof row.title, 'string');
    }
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
});
