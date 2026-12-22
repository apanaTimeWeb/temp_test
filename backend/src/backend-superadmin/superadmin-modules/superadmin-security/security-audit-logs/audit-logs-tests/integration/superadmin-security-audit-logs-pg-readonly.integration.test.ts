// RESPONSIBILITY: Read-only live PostgreSQL verification for superadmin-security/security-audit-logs.
// FLOW: node --test -> SuperadminSecurityAuditLogsRepository -> PostgreSQL (BEGIN READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminSecurityAuditLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-repositories/superadmin-security-audit-logs.repository.js';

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

test('security-audit-logs repository queries live PostgreSQL cleanly in READ ONLY transaction', async () => {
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

    const repo = new SuperadminSecurityAuditLogsRepository(ds as never);
    const result = await repo.findByFilterAsync({ page: 1, limit: 10 });
    assert.ok(Array.isArray(result.items) && Number.isInteger(result.total));
    assert.equal(result.meta.page, 1);

    const filtered = await repo.findByFilterAsync({ operation: 'SECURITY', actorId: 'admin', page: 1, limit: 5 });
    assert.ok(Array.isArray(filtered.items));

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
