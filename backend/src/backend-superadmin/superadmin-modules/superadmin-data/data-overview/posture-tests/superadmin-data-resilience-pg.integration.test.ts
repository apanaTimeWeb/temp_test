// RESPONSIBILITY: Read-only live PostgreSQL integration verification for data-overview (data-resilience-posture).
// FLOW: node --test -> BEGIN READ ONLY -> ReadRepository queries -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminDataResilienceReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-read.repository.js';

interface PgClientLike {
  connect(): Promise<void>;
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[]; rowCount: number | null }>;
  end(): Promise<void>;
}

function loadDatabaseUrl(): string | undefined {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  try {
    const text = readFileSync(resolve(process.cwd(), '.env'), 'utf8');
    const match = text.match(/^\s*DATABASE_URL\s*=\s*(.+)\s*$/m);
    return match?.[1]?.trim().replace(/^['"]|['"]$/g, '');
  } catch {
    return undefined;
  }
}

test('data-overview read repository executes all 5 queries cleanly against live PostgreSQL in READ ONLY transaction', async () => {
  const url = loadDatabaseUrl();
  assert.ok(url, 'DATABASE_URL must be configured for live PG verification');

  const require = createRequire(resolve(process.cwd(), 'package.json'));
  const { Client } = require('pg') as { Client: new (cfg: { connectionString: string }) => PgClientLike };
  const client = new Client({ connectionString: url });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    const ds = {
      isInitialized: true,
      async query(sql: string, params?: unknown[]) {
        const res = await client.query(sql, params);
        return res.rows;
      },
    };
    const reader = new SuperadminDataResilienceReadRepository(ds as never);

    const posture = await reader.getPostureAsync();
    assert.ok(Number.isFinite(posture.databaseBytes) && posture.databaseBytes > 0);

    const metrics = await reader.getOverviewMetricsAsync();
    assert.ok(metrics.platformDrScore >= 0 && metrics.platformDrScore <= 100);

    const rpoRto = await reader.getRpoRtoStatusAsync();
    assert.ok(rpoRto.rpoStatus === 'COMPLIANT' || rpoRto.rpoStatus === 'BREACHED' || rpoRto.rpoStatus === 'NO_BACKUP');
    assert.ok(rpoRto.rtoStatus === 'COMPLIANT' || rpoRto.rtoStatus === 'BREACHED' || rpoRto.rtoStatus === 'NOT_TESTED');
    assert.ok(rpoRto.lastDrillPassRate === null || (rpoRto.lastDrillPassRate >= 0 && rpoRto.lastDrillPassRate <= 100));

    const activity = await reader.getRecentActivityAsync();
    assert.ok(Array.isArray(activity));

    const storage = await reader.getStorageBreakdownAsync();
    assert.ok(Array.isArray(storage) && storage.length >= 1);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
