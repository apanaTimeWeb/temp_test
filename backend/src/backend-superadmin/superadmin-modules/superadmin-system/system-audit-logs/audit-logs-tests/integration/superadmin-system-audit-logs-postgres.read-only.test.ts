// RESPONSIBILITY: Live read-only PostgreSQL integration test for system-audit-logs (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import { SuperadminSystemAuditLogsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-repositories/superadmin-system-audit-logs-store.repository.js';
import { SuperadminSystemAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-services/superadmin-system-audit-logs.service.js';
import { STUB_SYSTEM_AUDIT_LOGS_ACTOR } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-tests/fixtures/core-contracts.stub.js';

const require = createRequire(import.meta.url);
const pg = require(path.resolve(process.cwd(), 'node_modules/pg')) as {
  Client: new (cfg: { connectionString: string }) => {
    connect(): Promise<void>;
    query(sql: string, params?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
    end(): Promise<void>;
  };
};

function readDatabaseUrl(): string {
  const envText = fs.readFileSync(path.resolve(process.cwd(), '.env'), 'utf8');
  const line = envText.split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL='));
  assert.ok(line, 'DATABASE_URL must be configured in backend/.env');
  return line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '');
}

test('system-audit-logs reads live public.audit_logs cleanly inside READ ONLY transaction', async () => {
  const client = new pg.Client({ connectionString: readDatabaseUrl() });
  await client.connect();
  let queue: Promise<unknown> = Promise.resolve();
  const serialQuery = (sql: string, params?: unknown[]): Promise<Array<Record<string, unknown>>> => {
    const next = queue.then(async () => (await client.query(sql, params)).rows);
    queue = next.catch(() => undefined);
    return next;
  };

  try {
    await client.query('BEGIN READ ONLY');
    const ds = { isInitialized: true, query: (sql: string, params?: unknown[]) => serialQuery(sql, params) } as unknown as DataSource;
    const repo = new SuperadminSystemAuditLogsStoreRepository(ds);
    const service = new SuperadminSystemAuditLogsService(repo);

    const res = await service.list(STUB_SYSTEM_AUDIT_LOGS_ACTOR, { page: 1, limit: 10 });
    assert.ok('items' in res);
    assert.equal(res.total, res.summary.total);
    assert.ok(res.total > 0);

    const escaped = await service.list(STUB_SYSTEM_AUDIT_LOGS_ACTOR, { search: '%_\\', page: 1, limit: 10 });
    assert.ok('items' in escaped);
    assert.equal(escaped.total, 0);

    const rag = await service.list(STUB_SYSTEM_AUDIT_LOGS_ACTOR, { format: 'rag', limit: 5 });
    assert.ok('chunks' in rag && rag.format === 'rag');
    assert.ok(rag.chunks.length > 0);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
