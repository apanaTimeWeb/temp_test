// RESPONSIBILITY: Read-only live PostgreSQL verification for superadmin-security/security-overview.
// FLOW: node --test -> SuperadminSecurityOverviewReadRepository -> PostgreSQL (BEGIN READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminSecurityOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.js';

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

test('security-overview repository queries live PostgreSQL cleanly in READ ONLY transaction', async () => {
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

    const repo = new SuperadminSecurityOverviewReadRepository(ds as never);
    const posture = await repo.getPostureAsync();
    assert.ok(posture.securityScore >= 0 && posture.securityScore <= 100);
    assert.ok(Array.isArray(posture.threatEvents));
    assert.ok(Number.isInteger(posture.failedLoginsCount));

    const libraries = await repo.listLibrariesAsync();
    assert.ok(Array.isArray(libraries));

    const admins = await repo.listAdminAccountsAsync();
    assert.ok(Array.isArray(admins));

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
