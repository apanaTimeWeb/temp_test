// RESPONSIBILITY: Read-only live PostgreSQL verification for libraries-overview read & enriched directory repositories.
// FLOW: node --test -> BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY -> read repositories -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminLibrariesOverviewEnrichedDirectoryRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-enriched-directory.repository.js';
import { SuperadminLibrariesOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-read.repository.js';

interface PgClientLike {
  connect(): Promise<void>;
  query(sql: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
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

test('libraries-overview read and enriched directory repositories query live PostgreSQL cleanly in READ ONLY REPEATABLE READ', async () => {
  const url = loadDatabaseUrl();
  assert.ok(url, 'DATABASE_URL must be configured for live PG verification');

  const require = createRequire(resolve(process.cwd(), 'package.json'));
  const { Client } = require('pg') as { Client: new (cfg: { connectionString: string }) => PgClientLike };
  const client = new Client({ connectionString: url });
  await client.connect();

  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const dbRes = await client.query('SELECT current_database() AS name');
    const dbName = String(dbRes.rows[0]?.name ?? '');
    const tx = {
      queryRunner: { isTransactionActive: true },
      async query(sql: string, params?: unknown[]) {
        const res = await client.query(sql, params);
        return res.rows;
      },
    };

    const reads = new SuperadminLibrariesOverviewReadRepository(dbName);
    const page = await reads.list(tx, 1, 10);
    assert.ok(Number.isInteger(page.total) && page.total >= 0);
    assert.equal(page.items.length, Math.min(10, page.total));
    if (page.items.length > 0) {
      const detail = await reads.detail(tx, page.items[0]!.id);
      assert.ok(detail && detail.id === page.items[0]!.id);
    }

    const enriched = new SuperadminLibrariesOverviewEnrichedDirectoryRepository(dbName);
    const enrichedPage = await enriched.list(tx, 1, 10, { search: '', status: null, planTier: null, includeOwner: false });
    assert.equal(enrichedPage.total, page.total);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
