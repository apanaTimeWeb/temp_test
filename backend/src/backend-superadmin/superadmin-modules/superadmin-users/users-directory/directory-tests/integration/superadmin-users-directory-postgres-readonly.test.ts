// RESPONSIBILITY: Live read-only PostgreSQL verification for users-directory against real library_os_master rows (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminUsersDirectorySearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.js';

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

test('users-directory live PostgreSQL read-only smoke test', async (t) => {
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
    const repo = new SuperadminUsersDirectorySearchRepository(ds);
    const page = await repo.listAsync({ page: 1, limit: 20 });
    const escaped = await repo.listAsync({ page: 1, limit: 20, search: '100%_test' });
    const libs = await repo.listLibrariesAsync('lib%_');
    const all = await repo.allAsync();
    assert.ok(Array.isArray(page.items) && page.total >= 0);
    assert.equal(page.summary.totalUsers, all.length);
    assert.equal(escaped.total, 0);
    assert.ok(Array.isArray(libs));
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
