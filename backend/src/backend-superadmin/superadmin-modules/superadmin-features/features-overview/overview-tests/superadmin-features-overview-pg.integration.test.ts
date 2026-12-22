// RESPONSIBILITY: Read-only live PostgreSQL integration verification for features-overview.
// FLOW: node --test -> BEGIN READ ONLY -> SearchRepository queries -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';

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

test('features-overview repository reads live PostgreSQL cleanly in READ ONLY transaction', async () => {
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
    const overviewRepo = new SuperadminFeaturesOverviewSearchRepository(ds as never);
    const modules = await overviewRepo.allAsync();
    assert.ok(Array.isArray(modules));
    const tenants = await overviewRepo.listTenantsAsync();
    assert.ok(Array.isArray(tenants));
    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
