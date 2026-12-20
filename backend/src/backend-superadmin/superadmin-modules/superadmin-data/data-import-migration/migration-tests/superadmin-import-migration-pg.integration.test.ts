// RESPONSIBILITY: Read-only live PostgreSQL integration verification for superadmin-import-migration.
// FLOW: node --test -> BEGIN READ ONLY -> ReadRepository queries -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminImportMigrationReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-read.repository.js';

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

test('import-migration read repository executes cleanly against live PostgreSQL in READ ONLY transaction', async () => {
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
    const reader = new SuperadminImportMigrationReadRepository(ds as never);

    const listed = await reader.listAsync({ page: 1, limit: 10 });
    assert.ok(Number.isInteger(listed.total) && listed.total >= 0);
    assert.ok(Array.isArray(listed.items));

    const overview = await reader.getOverviewAsync();
    assert.ok(Number.isInteger(overview.totalBatches) && overview.totalBatches >= 0);
    assert.ok(Number.isInteger(overview.totalRecordsIngested) && overview.totalRecordsIngested >= 0);

    const csv = await reader.listErrorsCsvAsync();
    assert.ok(csv.startsWith('batchId,rowNumber,fieldName,errorCode,severity,errorMessage,duplicateIdentifier,createdAt'));

    const libraries = await reader.listLibrariesAsync();
    assert.ok(Array.isArray(libraries));
    if (libraries.length > 0) {
      assert.equal(await reader.libraryExistsAsync(libraries[0]!.id), true);
    }
    assert.equal(await reader.libraryExistsAsync('00000000-0000-4000-8000-000000000000'), false);

    const missing = await reader.findByIdAsync('00000000-0000-4000-8000-000000000000');
    assert.equal(missing, null);
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
