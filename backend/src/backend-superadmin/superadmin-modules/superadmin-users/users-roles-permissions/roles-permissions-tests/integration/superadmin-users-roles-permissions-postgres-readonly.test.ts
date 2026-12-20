// RESPONSIBILITY: Live read-only PostgreSQL verification for users-roles-permissions & users-security-accounts (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminUsersRolesPermissionsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.repository.js';
import { SuperadminUsersSecurityAccountsGovernanceRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-repositories/superadmin-users-security-accounts-governance.repository.js';

const require = createRequire(import.meta.url);
const BACKEND_ROOT = path.resolve(process.cwd());
const pg = require(path.join(BACKEND_ROOT, 'node_modules/pg')) as {
  Client: new (opts: { connectionString: string }) => {
    connect(): Promise<void>;
    query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
    end(): Promise<void>;
  };
};

function readDatabaseUrl(): string | null {
  try {
    const envText = readFileSync(path.join(BACKEND_ROOT, '.env'), 'utf8');
    const line = envText.split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL='));
    return line ? line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '') || null : null;
  } catch {
    return null;
  }
}

test('users-roles-permissions & security-accounts live PostgreSQL read-only smoke test', async (t) => {
  const dbUrl = readDatabaseUrl();
  if (!dbUrl) {
    t.skip('DATABASE_URL not configured in backend/.env');
    return;
  }
  const client = new pg.Client({ connectionString: dbUrl });
  await client.connect();
  let queue = Promise.resolve();
  const serialQuery = (sql: string, params?: unknown[]) => {
    const next = queue.then(() => client.query(sql, params).then((r) => r.rows));
    queue = next.then(() => undefined, () => undefined);
    return next;
  };
  try {
    await client.query('BEGIN READ ONLY');
    const ds = { isInitialized: true, query: serialQuery } as unknown as DataSource;
    const rolesRepo = new SuperadminUsersRolesPermissionsWriteRepository(ds);
    const secRepo = new SuperadminUsersSecurityAccountsGovernanceRepository(ds);
    const rolesPage = await rolesRepo.listPaginatedAsync({ page: 1, limit: 20 });
    const escapedRoles = await rolesRepo.listPaginatedAsync({ page: 1, limit: 20, search: '100%_test' });
    const usersPage = await rolesRepo.listUsersPaginatedAsync({ page: 1, limit: 10 });
    const lock = await secRepo.getLockAsync('00000000-0000-4000-8000-000000000000');
    const elev = await secRepo.getElevationAsync('00000000-0000-4000-8000-000000000000');
    assert.ok(Array.isArray(rolesPage.items) && rolesPage.total >= 0);
    assert.equal(escapedRoles.total, 0);
    assert.ok(Array.isArray(usersPage.items) && usersPage.total >= 0);
    assert.equal(lock, undefined);
    assert.equal(elev, undefined);
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
