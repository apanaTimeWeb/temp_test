import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendPkgJson = path.resolve(__dirname, '../../backend/package.json');
const require = createRequire(backendPkgJson);
const pg = require('pg');

const host = process.env.DB_HOST || '127.0.0.1';
const port = Number(process.env.DB_PORT || '5432');
const user = process.env.DB_USERNAME || 'postgres';
const password = process.env.DB_PASSWORD || 'postgres';
const testDb = process.env.TEST_DB_NAME || process.env.DB_NAME || 'library_os_test';
const templateDb = process.env.TEMPLATE_DB_NAME || 'library_os_master';

if (!testDb.endsWith('_test')) {
  console.error(`SAFETY_ABORT: Refusing to reset non-test database "${testDb}". Database name must end with "_test".`);
  process.exit(1);
}

// 1. Ensure testDb exists (create from templateDb if missing on fresh machine)
const adminClient = new pg.Client({ host, port, user, password, database: 'postgres' });
await adminClient.connect();
try {
  const exists = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [testDb]);
  if (exists.rowCount === 0) {
    await adminClient.query(`CREATE DATABASE "${testDb}" WITH TEMPLATE "${templateDb}" OWNER "${user}"`);
    console.log(`[e2e-db] Created test database "${testDb}" from "${templateDb}"`);
  }
} finally {
  await adminClient.end();
}

// 2. Truncate all domain tables (keep TypeORM migration metadata intact & live connection pools alive)
const testClient = new pg.Client({ host, port, user, password, database: testDb });
await testClient.connect();
try {
  const tablesRes = await testClient.query(
    `SELECT tablename FROM pg_tables
     WHERE schemaname = 'public'
       AND tablename NOT IN ('migrations', 'typeorm_metadata')
     ORDER BY tablename`,
  );
  const rawTables = tablesRes.rows.map((r) => `"public"."${r.tablename}"`);
  if (rawTables.length > 0) {
    await testClient.query('BEGIN');
    for (const tbl of rawTables) {
      await testClient.query(`ALTER TABLE ${tbl} DISABLE TRIGGER USER`);
    }
    await testClient.query(`TRUNCATE TABLE ${rawTables.join(', ')} RESTART IDENTITY CASCADE`);
    for (const tbl of rawTables) {
      await testClient.query(`ALTER TABLE ${tbl} ENABLE TRIGGER USER`);
    }
    await testClient.query('COMMIT');
  }

  // 3. Seed baseline system roles required across auth / admin / manager / superadmin flows
  const roles = [
    { name: 'superadmin', desc: 'Platform Superadmin Role', cat: 'PLATFORM', scope: 'PLATFORM' },
    { name: 'admin', desc: 'Library Owner / Admin Role', cat: 'TENANT', scope: 'LIBRARY' },
    { name: 'manager', desc: 'Branch Manager Role', cat: 'TENANT', scope: 'BRANCH' },
  ];
  for (const r of roles) {
    await testClient.query(
      `INSERT INTO public.roles (id, name, description, role_category, scope, is_system_role, temporary_expiry_allowed, revision)
       VALUES ($1, $2, $3, $4, $5, true, false, 1)
       ON CONFLICT DO NOTHING`,
      [randomUUID(), r.name, r.desc, r.cat, r.scope],
    );
  }
  console.log(`[e2e-db] Reset "${testDb}" (${rawTables.length} tables truncated) & seeded baseline roles.`);
} finally {
  await testClient.end();
}
