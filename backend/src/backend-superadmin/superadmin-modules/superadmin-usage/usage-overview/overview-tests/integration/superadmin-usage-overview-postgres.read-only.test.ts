// RESPONSIBILITY: Live read-only PostgreSQL integration test for usage-overview (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';
import { SuperadminUsageOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-rag.mapper.js';
import { SuperadminUsageOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-response.mapper.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import { SuperadminUsageOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-authorization.service.js';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-system-usage-summary-query.service.js';
import { SuperadminUsageOverviewUsageListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-usage-list-query.service.js';

const require = createRequire(import.meta.url);
const pg = require(path.resolve(process.cwd(), 'node_modules/pg')) as {
  Client: new (cfg: { connectionString: string }) => {
    connect(): Promise<void>;
    query(sql: string, params?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
    end(): Promise<void>;
  };
};

function readDatabaseUrl(): string {
  const envText = fs.readFileSync(path.resolve(process.cwd(), '.env'), 'utf8');
  const line = envText.split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL='));
  assert.ok(line, 'DATABASE_URL must be configured in backend/.env');
  return line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '');
}

const ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000011',
  sessionId: '00000000-0000-4000-8000-000000000012',
  roleId: 'SUPERADMIN',
  permissions: Object.values(SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS),
  requestId: '00000000-0000-4000-8000-000000000013',
  ipAddress: '127.0.0.1',
};

test('usage-overview reads live PostgreSQL cleanly inside READ ONLY transaction', async () => {
  const client = new pg.Client({ connectionString: readDatabaseUrl() });
  await client.connect();
  let queue: Promise<unknown> = Promise.resolve();
  const serialQuery = (sql: string, params?: unknown[]): Promise<Array<Record<string, unknown>>> => {
    const next = queue.then(async () => (await client.query(sql, params)).rows);
    queue = next.catch(() => undefined);
    return next;
  };

  try {
    await client.query('BEGIN READ ONLY');
    const ds = { isInitialized: true, query: (sql: string, params?: unknown[]) => serialQuery(sql, params) } as unknown as DataSource;
    const repo = new SuperadminUsageOverviewSearchRepository(ds);
    const auth = new SuperadminUsageOverviewAuthorizationService();
    const resMap = new SuperadminUsageOverviewResponseMapper();
    const listSvc = new SuperadminUsageOverviewUsageListQueryService(auth, repo, resMap, new SuperadminUsageOverviewRagMapper());
    const sumSvc = new SuperadminUsageOverviewSystemUsageSummaryQueryService(auth, repo, resMap);

    const list = await listSvc.execute(ACTOR, { page: 1, limit: 10 });
    assert.ok('items' in list);
    assert.equal(list.total, list.summary.totalLibraries);

    const escaped = await listSvc.execute(ACTOR, { search: '%_\\', planTier: '%_\\', page: 1, limit: 10 });
    assert.ok('items' in escaped);
    assert.equal(escaped.total, 0);

    const summary = await sumSvc.execute(ACTOR);
    assert.equal(summary.summary.totalLibraries, list.total);

    const rag = await listSvc.execute(ACTOR, { format: 'rag', page: 1, limit: 5 });
    assert.ok('format' in rag && rag.format === 'rag');
    assert.match(rag.document, /# Superadmin Usage & Limit Overview/);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
