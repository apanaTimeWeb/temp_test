// RESPONSIBILITY: Live read-only PostgreSQL integration test for support-tickets (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import { SuperadminSupportTicketsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.repository.js';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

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

test('support-tickets reads live PostgreSQL cleanly inside READ ONLY transaction', async () => {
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
    const repo = new SuperadminSupportTicketsSearchRepository(ds);
    const service = new SuperadminSupportTicketsService(repo);

    const list = await service.list({ page: 1, limit: 10 }, 'json');
    assert.equal(list.total, list.summary.total);

    const escaped = await service.list({ search: '%_\\', page: 1, limit: 10 }, 'json');
    assert.equal(escaped.total, 0);

    const rag = await service.list({ page: 1, limit: 5 }, 'rag');
    assert.ok(rag.ragContext?.text.includes('Support Tickets'));

    if (list.items.length > 0) {
      const found = await repo.findByIdAsync(list.items[0].id);
      assert.equal(found?.id, list.items[0].id);
    }

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
