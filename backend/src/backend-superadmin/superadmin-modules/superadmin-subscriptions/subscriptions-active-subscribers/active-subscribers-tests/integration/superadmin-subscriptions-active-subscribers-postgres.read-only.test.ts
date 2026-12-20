// RESPONSIBILITY: Live read-only PostgreSQL integration test for subscriptions-active-subscribers (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import { SuperadminSubscriptionsActiveSubscribersRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.js';
import { SuperadminSubscriptionsActiveSubscribersResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.js';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';
import { SuperadminSubscriptionsActiveSubscribersSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-search.repository.js';
import { SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.js';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.js';
import { STUB_SUPERADMIN_ACTOR } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-tests/fixtures/core-contracts.stub.js';

const require = createRequire(import.meta.url);
const pg = require(path.resolve(process.cwd(), 'node_modules/pg')) as {
  Client: new (cfg: { connectionString: string }) => {
    connect(): Promise<void>;
    query(sql: string, params?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
    end(): Promise<void>;
  };
};

function readDatabaseUrl(): string {
  const envPath = path.resolve(process.cwd(), '.env');
  const envText = fs.readFileSync(envPath, 'utf8');
  const line = envText.split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL='));
  assert.ok(line, 'DATABASE_URL must be configured in backend/.env');
  return line.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '');
}

test('active-subscribers reads live PostgreSQL cleanly inside READ ONLY transaction', async () => {
  const client = new pg.Client({ connectionString: readDatabaseUrl() });
  await client.connect();
  let queue: Promise<unknown> = Promise.resolve();
  const serialQuery = (sql: string, params?: unknown[]): Promise<Array<Record<string, unknown>>> => {
    const next = queue.then(async () => {
      const res = await client.query(sql, params);
      return res.rows;
    });
    queue = next.catch(() => undefined);
    return next;
  };

  try {
    await client.query('BEGIN READ ONLY');
    const ds = {
      isInitialized: true,
      query: (sql: string, params?: unknown[]) => serialQuery(sql, params),
    } as unknown as DataSource;

    const readRepo = new SuperadminSubscriptionsActiveSubscribersReadRepository(ds);
    const searchRepo = new SuperadminSubscriptionsActiveSubscribersSearchRepository(readRepo);
    const queryService = new SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService(
      new SuperadminSubscriptionsActiveSubscribersAuthorizationService(),
      readRepo,
      new SuperadminSubscriptionsActiveSubscribersResponseMapper(),
      new SuperadminSubscriptionsActiveSubscribersRagMapper(),
    );

    const listRes = await queryService.execute(STUB_SUPERADMIN_ACTOR, { page: 1, limit: 10 });
    assert.ok('items' in listRes);
    assert.equal(listRes.total, listRes.summary.totalSubscribers);

    const escapedSearch = await queryService.execute(STUB_SUPERADMIN_ACTOR, {
      search: '%_\\',
      page: 1,
      limit: 10,
    });
    assert.ok('items' in escapedSearch);
    assert.equal(escapedSearch.total, 0);

    const paidFiltered = await queryService.execute(STUB_SUPERADMIN_ACTOR, {
      status: 'Paid',
      page: 1,
      limit: 10,
    });
    assert.ok('items' in paidFiltered);
    assert.equal(paidFiltered.total, listRes.summary.paidCount);

    const overdueWithPhone = await searchRepo.searchOverdueWithPhoneAsync();
    assert.ok(Array.isArray(overdueWithPhone));

    const ragRes = await queryService.execute(STUB_SUPERADMIN_ACTOR, {
      format: 'rag',
      page: 1,
      limit: 5,
    });
    assert.ok('format' in ragRes && ragRes.format === 'rag');
    assert.match(ragRes.document, /# Superadmin Active Subscribers Directory/);

    if (listRes.items.length > 0) {
      const byIds = await readRepo.findByIdsAsync([listRes.items[0].id]);
      assert.equal(byIds.length, 1);
      assert.equal(byIds[0].id, listRes.items[0].id);
    }

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
