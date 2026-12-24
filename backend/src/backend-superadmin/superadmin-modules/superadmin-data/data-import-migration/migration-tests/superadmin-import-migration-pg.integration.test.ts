// RESPONSIBILITY: Read-only live PostgreSQL integration verification for Reading Room superadmin-import-migration (incl. branches & DB duplicate lookup).
// FLOW: node --test -> BEGIN READ ONLY -> ReadRepository + lookupExistingImportKeysAsync -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { lookupExistingImportKeysAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-commit.helper.js';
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

test('import-migration read repository and live duplicate lookup execute cleanly against PostgreSQL in READ ONLY transaction', async () => {
  const url = loadDatabaseUrl();
  assert.ok(url, 'DATABASE_URL must be configured for live PG verification');

  const require = createRequire(resolve(process.cwd(), 'package.json'));
  const { Client } = require('pg') as { Client: new (cfg: { connectionString: string }) => PgClientLike };
  const client = new Client({ connectionString: url });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    const queryFn = async (sql: string, params?: unknown[]) => (await client.query(sql, params)).rows;
    const reader = new SuperadminImportMigrationReadRepository({ isInitialized: true, query: queryFn } as never);

    const listed = await reader.listAsync({ page: 1, limit: 10 });
    assert.ok(Number.isInteger(listed.total) && listed.total >= 0);

    const overview = await reader.getOverviewAsync();
    assert.ok(Number.isInteger(overview.totalBatches) && overview.totalBatches >= 0);

    const csv = await reader.listErrorsCsvAsync();
    assert.ok(csv.startsWith('batchId,rowNumber,fieldName,errorCode,severity,errorMessage,duplicateIdentifier,createdAt'));

    const libraries = await reader.listLibrariesAsync();
    assert.ok(Array.isArray(libraries));
    const branches = await reader.listBranchesAsync();
    assert.ok(Array.isArray(branches));
    if (branches[0]) {
      const check = await reader.branchBelongsToLibraryAsync(branches[0].id, branches[0].libraryId);
      assert.equal(check.exists, true);
      for (const entity of ['MEMBERS', 'SEATS', 'LOCKERS', 'PAYMENTS'] as const) {
        const res = await lookupExistingImportKeysAsync(queryFn, entity, branches[0].libraryId, branches[0].id);
        assert.ok(res.dbKeys instanceof Set);
        assert.ok(res.memberRefMap instanceof Map);
      }
    }
    assert.equal(await reader.libraryExistsAsync('00000000-0000-4000-8000-000000000000'), false);
    assert.equal(await reader.findByIdAsync('00000000-0000-4000-8000-000000000000'), null);
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
