// RESPONSIBILITY: Read-only live PostgreSQL integration test verifying data-archive-retention queries execute cleanly against real schema.
// FLOW: node:test -> BEGIN READ ONLY -> SuperadminDataArchivalRetentionPolicyReadRepository -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminDataArchivalRetentionPolicyReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.js';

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
    const envPath = resolve(process.cwd(), '.env');
    const content = readFileSync(envPath, 'utf8');
    const match = content.match(/^DATABASE_URL=(.+)$/m);
    return match ? match[1].trim().replace(/^["']|["']$/g, '') : null;
  } catch {
    return null;
  }
}

test('live PostgreSQL read-only query parity for data-archive-retention', async (t) => {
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
    const repo = new SuperadminDataArchivalRetentionPolicyReadRepository(ds);

    const policy = await repo.getPolicyAsync();
    assert.ok(policy.purgeAfterDays >= policy.archiveAfterDays);

    const rules = await repo.listRulesAsync();
    assert.ok(Array.isArray(rules));

    const records = await repo.listArchiveRecordsAsync({ entityType: 'ALL', storageTier: 'ALL' });
    assert.ok(Array.isArray(records));

    const stats = await repo.getOverviewStatsAsync();
    assert.equal(stats.totalArchivedCount, stats.totalArchivedRecords);
    assert.ok(stats.activeRetentionRulesCount >= 0);
    assert.ok(stats.activeLegalHoldsCount >= 0);
    assert.ok(stats.totalColdStorageBytes >= 0);
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
});
