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
       AND tablename NOT IN ('migrations', 'typeorm_metadata', 'permissions')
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
  // 4. Ensure required platform permissions exist (readiness probe checks Plans + Libraries keys)
  const requiredPermKeys = [
    'superadmin.plans.catalog.create',
    'superadmin.plans.catalog.replace',
    'superadmin.plans.catalog.list',
    'superadmin.plans.catalog.detail',
    'superadmin.plans.promotions.create',
    'superadmin.plans.promotions.replace',
    'superadmin.plans.promotions.list',
    'superadmin.plans.promotions.detail',
    'superadmin.libraries.overview.create',
    'superadmin.libraries.overview.replace',
    'superadmin.libraries.overview.list',
    'superadmin.libraries.overview.detail',
    'superadmin.libraries.overview.plans.list',
    'superadmin.libraries.overview.organization.read',
    'superadmin.libraries.overview.owners.search',
    'superadmin.libraries.overview.status.update',
    'superadmin.libraries.overview.settings.update',
  ];
  for (const pk of requiredPermKeys) {
    const parts = pk.split('.');
    await testClient.query(
      `INSERT INTO public.permissions (id, permission_key, module_key, action_key, description)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT DO NOTHING`,
      [randomUUID(), pk, parts.slice(0, -1).join('.'), parts.at(-1), `E2E seed for ${pk}`],
    );
  }

  // 5. Seed deterministic Superadmin + Denied Admin actors, active sessions, role & permission bindings for live E2E
  const saUserId = '00000000-0000-4000-8000-000000000001';
  const saSessionId = '00000000-0000-4000-8000-000000000010';
  const admUserId = '00000000-0000-4000-8000-000000000002';
  const admSessionId = '00000000-0000-4000-8000-000000000020';

  await testClient.query(
    `INSERT INTO public.users (id, display_name, email, username, status, revision)
     VALUES
       ($1, 'E2E Superadmin', 'e2e.superadmin@libraryos.invalid', 'e2e_superadmin', 'ACTIVE', 1),
       ($2, 'E2E Denied Admin', 'e2e.admin@libraryos.invalid', 'e2e_admin', 'ACTIVE', 1)
     ON CONFLICT (id) DO NOTHING`,
    [saUserId, admUserId],
  );

  await testClient.query(
    `INSERT INTO public.user_sessions (id, user_id, device, last_seen_at, status, expires_at, revision)
     VALUES
       ($1, $2, 'e2e-harness', now(), 'ACTIVE', now() + interval '1 day', 1),
       ($3, $4, 'e2e-harness', now(), 'ACTIVE', now() + interval '1 day', 1)
     ON CONFLICT (id) DO NOTHING`,
    [saSessionId, saUserId, admSessionId, admUserId],
  );

  const saRoleRes = await testClient.query(`SELECT id FROM public.roles WHERE lower(name) = 'superadmin' LIMIT 1`);
  const admRoleRes = await testClient.query(`SELECT id FROM public.roles WHERE lower(name) = 'admin' LIMIT 1`);
  const saRoleId = saRoleRes.rows[0]?.id;
  const admRoleId = admRoleRes.rows[0]?.id;

  if (saRoleId) {
    await testClient.query(
      `INSERT INTO public.role_user_assignments (id, role_id, user_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [randomUUID(), saRoleId, saUserId],
    );
    const allPermsRes = await testClient.query(`SELECT id FROM public.permissions WHERE deleted_at IS NULL`);
    for (const pr of allPermsRes.rows) {
      await testClient.query(
        `INSERT INTO public.permission_role_assignments (id, role_id, permission_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [randomUUID(), saRoleId, pr.id],
      );
    }
  }
  if (admRoleId) {
    await testClient.query(
      `INSERT INTO public.role_user_assignments (id, role_id, user_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [randomUUID(), admRoleId, admUserId],
    );
  }

  console.log(`[e2e-db] Reset "${testDb}" (${rawTables.length} tables truncated) & seeded baseline roles/permissions.`);
} finally {
  await testClient.end();
}
