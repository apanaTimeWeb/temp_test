// RESPONSIBILITY: Live read-only PostgreSQL verification for usage-quota-requests (no writes/DDL; runs inside BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminUsageQuotaRequestsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-search.repository.js';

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
    if (!line) return null;
    return line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '') || null;
  } catch {
    return null;
  }
}

test('usage-quota-requests live PostgreSQL read-only smoke test', async (t) => {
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
    const repo = new SuperadminUsageQuotaRequestsSearchRepository(ds);
    const page = await repo.findPageAsync({ page: 1, limit: 10, search: '100%_test' });
    const kpis = await repo.getKpisAsync();
    const all = await repo.allAsync();
    assert.ok(Array.isArray(page.items));
    assert.ok(Number.isInteger(page.total) && page.total >= 0);
    assert.equal(kpis.totalRequests, all.length);
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
