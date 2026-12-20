// RESPONSIBILITY: Read-only live PostgreSQL integration test verifying data-backup-operations queries match real schema.
// FLOW: node:test -> BEGIN READ ONLY -> SuperadminBackupOperationsStoreRepository -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminBackupOperationsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-store.repository.js';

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

test('live PostgreSQL read-only query parity for data-backup-operations', async (t) => {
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
    const repo = new SuperadminBackupOperationsStoreRepository(ds);

    const all = await repo.listAsync();
    assert.ok(Array.isArray(all));

    const schedules = await repo.listAsync({ kind: 'SCHEDULE' });
    assert.ok(Array.isArray(schedules));

    const missing = await repo.findByIdAsync('00000000-0000-4000-8000-000000000000');
    assert.equal(missing, undefined);
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
});
