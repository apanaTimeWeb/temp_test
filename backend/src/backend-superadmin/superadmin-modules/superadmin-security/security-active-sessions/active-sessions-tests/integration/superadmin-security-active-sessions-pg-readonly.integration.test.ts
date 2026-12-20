// RESPONSIBILITY: Read-only live PostgreSQL verification for superadmin-security/security-active-sessions.
// FLOW: node --test -> SuperadminSecurityActiveSessionsReadRepository -> PostgreSQL (BEGIN READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminSecurityActiveSessionsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-read.repository.js';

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

test('security-active-sessions repository queries live PostgreSQL cleanly in READ ONLY transaction', async () => {
  const url = loadDatabaseUrl();
  assert.ok(url, 'DATABASE_URL must be configured for live PG verification');

  const require = createRequire(resolve(process.cwd(), 'package.json'));
  const { Client } = require('pg') as { Client: new (cfg: { connectionString: string }) => PgClientLike };
  const client = new Client({ connectionString: url });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    let chain: Promise<unknown> = Promise.resolve();
    const ds = {
      isInitialized: true,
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

    const repo = new SuperadminSecurityActiveSessionsReadRepository(ds as never);
    const page = await repo.findPageAsync({ page: 1, limit: 10, scope: 'all' });
    assert.ok(Array.isArray(page.items) && Number.isInteger(page.meta.total));
    assert.ok(Number.isInteger(page.scopeCounts.all));

    const missing = await repo.findByIdAsync('missing-session-id');
    assert.equal(missing, undefined);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
