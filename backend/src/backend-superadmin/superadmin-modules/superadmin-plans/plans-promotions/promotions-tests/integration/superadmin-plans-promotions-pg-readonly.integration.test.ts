// RESPONSIBILITY: Read-only live PostgreSQL verification for superadmin-plans/plans-promotions.
// FLOW: node --test -> SuperadminPlansPromotionsReadRepository | SuperadminPlansPromotionsSearchRepository -> PostgreSQL (REPEATABLE READ READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminPlansPromotionsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-read.repository.js';
import { SuperadminPlansPromotionsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-search.repository.js';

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

test('plans-promotions read and search repositories query live PostgreSQL cleanly in REPEATABLE READ READ ONLY', async () => {
  const url = loadDatabaseUrl();
  assert.ok(url, 'DATABASE_URL must be configured for live PG verification');

  const require = createRequire(resolve(process.cwd(), 'package.json'));
  const { Client } = require('pg') as { Client: new (cfg: { connectionString: string }) => PgClientLike };
  const client = new Client({ connectionString: url });
  await client.connect();

  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const dbRows = await client.query('SELECT current_database() AS database_name');
    const masterDatabase = String(dbRows.rows[0]?.database_name ?? '');
    assert.ok(/^[a-z][a-z0-9_]{0,62}$/.test(masterDatabase), `Unexpected database name: ${masterDatabase}`);

    let chain: Promise<unknown> = Promise.resolve();
    const runner = {
      query(sql: string, params?: unknown[]): Promise<Record<string, unknown>[]> {
        const next = chain.then(async () => {
          const res = await client.query(sql, params);
          return res.rows;
        });
        chain = next.then(
          () => undefined,
          () => undefined,
        );
        return next;
      },
    };

    const readRepo = new SuperadminPlansPromotionsReadRepository(masterDatabase);
    const searchRepo = new SuperadminPlansPromotionsSearchRepository(masterDatabase);

    const keyset = await readRepo.list(runner, { limit: 10 });
    assert.ok(Array.isArray(keyset.items) && keyset.items.length > 0);
    assert.equal(typeof keyset.items[0].code, 'string');

    const numbered = await readRepo.listPage(runner, { page: 1, limit: 10 });
    assert.equal(numbered.meta.total >= keyset.items.length, true);
    assert.equal(numbered.items[0].id, keyset.items[0].id);

    const found = await readRepo.find(runner, keyset.items[0].id);
    assert.ok(found !== null);
    assert.equal(found.id, keyset.items[0].id);

    const missing = await readRepo.find(runner, '00000000-0000-4000-8000-000000000099');
    assert.equal(missing, null);

    const searched = await searchRepo.searchPage(runner, {
      page: 1,
      limit: 10,
      active: true,
      sortBy: 'code',
      sortOrder: 'ASC',
    });
    assert.ok(Array.isArray(searched.items) && searched.meta.total >= 0);

    const redemptions = await runner.query(
      "SELECT count(*)::int AS total FROM public.superadmin_plans_promotion_redemptions",
    );
    assert.equal(typeof redemptions[0]?.total, 'number');

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
