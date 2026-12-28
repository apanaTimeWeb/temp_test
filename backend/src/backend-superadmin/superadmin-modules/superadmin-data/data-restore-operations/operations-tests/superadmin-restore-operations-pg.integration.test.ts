// RESPONSIBILITY: Read-only live PostgreSQL integration verification for data-restore-operations.
// FLOW: node --test -> BEGIN READ ONLY -> ReadRepository queries -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminRestoreOperationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-read.repository.js';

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

test('data-restore-operations read repository executes cleanly against live PostgreSQL in READ ONLY transaction', async () => {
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
    const reader = new SuperadminRestoreOperationsReadRepository(ds as never);

    const ops = await reader.listAsync();
    assert.ok(Array.isArray(ops));

    const overview = await reader.getOverviewAsync();
    assert.ok(Number.isInteger(overview.totalSnapshots) && overview.totalSnapshots >= 0);
    assert.ok(['PASSED', 'VERIFICATION_ONLY', 'RUNNING', 'FAILED', 'SCHEDULED', 'NOT_TESTED'].includes(overview.lastDrillResult.status));
    if (overview.lastDrillResult.status === 'NOT_TESTED') {
      assert.equal(overview.lastDrillResult.simulatedRtoMinutes, null);
    }

    const snapshots = await reader.listSnapshotsAsync({ scope: 'ALL' });
    assert.ok(Array.isArray(snapshots));
    const tenantSnapshots = await reader.listSnapshotsAsync({ scope: 'TENANT_ISOLATED' });
    assert.ok(Array.isArray(tenantSnapshots));

    const drills = await reader.listDrillsAsync();
    assert.ok(Array.isArray(drills));

    assert.equal(await reader.libraryExistsAsync('00000000-0000-4000-8000-000000000000'), false);
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
