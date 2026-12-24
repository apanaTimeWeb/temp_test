// RESPONSIBILITY: Read-only live PostgreSQL integration test verifying data-export-management queries, real row counts, and Reading Room dataset SQL.
// FLOW: node:test -> BEGIN READ ONLY -> SuperadminExportManagementStoreRepository + queryExportDatasetsAsync -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { queryExportDatasetsAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-dataset.helper.js';
import { SuperadminExportManagementStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store.repository.js';

interface PgClientLike {
  connect(): Promise<void>;
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
  end(): Promise<void>;
}

const require = createRequire(resolve(process.cwd(), 'package.json'));
const pgModule = require('pg') as { Client: new (config: { connectionString: string }) => PgClientLike };

function loadDatabaseUrl(): string | null {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  try {
    const content = readFileSync(resolve(process.cwd(), '.env'), 'utf8');
    const match = content.match(/^DATABASE_URL=(.+)$/m);
    return match ? match[1].trim().replace(/^["']|["']$/g, '') : null;
  } catch {
    return null;
  }
}

test('live PostgreSQL read-only query parity and real counts for data-export-management', async (t) => {
  const databaseUrl = loadDatabaseUrl();
  if (!databaseUrl) {
    t.skip('DATABASE_URL not configured in environment or .env');
    return;
  }
  const client = new pgModule.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const ds = {
      isInitialized: true,
      query: async (sql: string, params?: unknown[]) => (await client.query(sql, params)).rows,
    } as unknown as DataSource;
    const repo = new SuperadminExportManagementStoreRepository(ds);

    const list = await repo.listAsync({ page: 1, limit: 10 });
    assert.ok(Array.isArray(list.items));
    assert.ok(list.total >= 0);

    const overview = await repo.getOverviewAsync();
    assert.ok(overview.totalJobs >= 0);
    assert.ok(overview.completedTodayCount <= overview.readyJobs);

    const tenants = await repo.listTenantsAsync();
    assert.ok(Array.isArray(tenants));
    if (tenants[0]) {
      const checkRows = (await client.query(
        `SELECT (
           (SELECT count(*)::int FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL) +
           (SELECT count(*)::int FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL) +
           (SELECT count(*)::int FROM public.admin_lockers WHERE library_id = $1::uuid AND deleted_at IS NULL) +
           (SELECT count(*)::int FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL)
         )::int AS real_count`,
        [tenants[0].libraryId],
      )).rows as Array<{ real_count: number }>;
      assert.equal(tenants[0].recordCount, Number(checkRows[0].real_count));

      const dataset = await queryExportDatasetsAsync(
        ds,
        ['members', 'seats', 'lockers', 'payments', 'shifts', 'expenses', 'audit_logs'],
        tenants[0].libraryId,
        null,
      );
      for (const key of ['MEMBERS', 'SEATS', 'LOCKERS', 'PAYMENTS', 'SHIFTS', 'EXPENSES', 'AUDIT_LOGS']) {
        assert.ok(Array.isArray(dataset[key]), `Expected array for ${key}`);
      }
    }

    const branches = await repo.listBranchesAsync();
    assert.ok(Array.isArray(branches));
    if (branches[0]) {
      assert.equal(await repo.branchBelongsToLibraryAsync(branches[0].branchId, branches[0].libraryId), true);
      const branchDataset = await queryExportDatasetsAsync(
        ds,
        ['members', 'seats', 'lockers', 'payments', 'shifts'],
        branches[0].libraryId,
        branches[0].branchId,
      );
      for (const key of ['MEMBERS', 'SEATS', 'LOCKERS', 'PAYMENTS', 'SHIFTS']) {
        assert.ok(Array.isArray(branchDataset[key]), `Expected branch-scoped array for ${key}`);
      }
    }
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
});
