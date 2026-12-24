// RESPONSIBILITY: Live read-only PostgreSQL integration test for system-health-overview (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import { SuperadminSystemHealthOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.repository.js';
import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';
import { STUB_SYSTEM_HEALTH_ACTOR } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-tests/fixtures/core-contracts.stub.js';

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

test('system-health-overview probes live PostgreSQL cleanly inside READ ONLY transaction', async () => {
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
    const service = new SuperadminSystemHealthOverviewService(new SuperadminSystemHealthOverviewReadRepository(ds));

    const overview = await service.getHealth(STUB_SYSTEM_HEALTH_ACTOR, { format: 'json' });
    assert.ok(overview.status === 'HEALTHY' || overview.status === 'DEGRADED');
    if ('postgresMaster' in overview) {
      assert.equal(overview.postgresMaster, 'UP');
      assert.ok(overview.telemetry.dbConnections >= 1);
      const hasOutboxIssue = overview.outboxLagEvents >= 100;
      if (hasOutboxIssue) assert.equal(overview.status, 'DEGRADED');
    }

    const rag = await service.getHealth(STUB_SYSTEM_HEALTH_ACTOR, { format: 'rag' });
    assert.ok('chunks' in rag && rag.format === 'rag');
    assert.equal(rag.status, overview.status);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
