// RESPONSIBILITY: Read-only live PostgreSQL verification for superadmin-security/security-login-security.
// FLOW: node --test -> SuperadminSecurityLoginSecurityReadRepository -> PostgreSQL (BEGIN READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminSecurityLoginSecurityReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-read.repository.js';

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

test('security-login-security repository queries live PostgreSQL cleanly in READ ONLY transaction', async () => {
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

    const repo = new SuperadminSecurityLoginSecurityReadRepository(ds as never);
    const policy = await repo.getPolicyAsync();
    assert.ok(policy === null || typeof policy.maxFailed === 'number');

    const locked = await repo.findLockedAccountsAsync(1, 10);
    assert.ok(Array.isArray(locked.items) && Number.isInteger(locked.meta.total));

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
