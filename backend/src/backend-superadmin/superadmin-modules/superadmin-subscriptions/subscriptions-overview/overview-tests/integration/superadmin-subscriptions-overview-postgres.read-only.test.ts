// RESPONSIBILITY: Live read-only PostgreSQL integration test for subscriptions-overview (BEGIN READ ONLY + ROLLBACK).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import { SuperadminSubscriptionsOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-rag.mapper.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';
import { STUB_OVERVIEW_ACTOR } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-tests/fixtures/core-contracts.stub.js';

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

test('subscriptions-overview reads live PostgreSQL cleanly inside READ ONLY transaction', async () => {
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
    const repo = new SuperadminSubscriptionsOverviewSearchRepository(ds);
    const auth = new SuperadminSubscriptionsOverviewAuthorizationService();
    const resMap = new SuperadminSubscriptionsOverviewResponseMapper();
    const listSvc = new SuperadminSubscriptionsOverviewSubscriptionListQueryService(auth, repo, resMap, new SuperadminSubscriptionsOverviewRagMapper());
    const sumSvc = new SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService(auth, repo, resMap);
    const histSvc = new SuperadminSubscriptionsOverviewSubscriptionHistoryService(auth, repo);

    const list = await listSvc.execute(STUB_OVERVIEW_ACTOR, { page: 1, limit: 10 });
    assert.ok('items' in list);
    assert.equal(list.total, list.summary.totalSubscriptions);

    const escaped = await listSvc.execute(STUB_OVERVIEW_ACTOR, { search: '%_\\', page: 1, limit: 10 });
    assert.ok('items' in escaped);
    assert.equal(escaped.total, 0);

    const summary = await sumSvc.execute(STUB_OVERVIEW_ACTOR);
    assert.equal(summary.summary.totalSubscriptions, list.total);

    const plans = await listSvc.listPlans(STUB_OVERVIEW_ACTOR);
    assert.equal(plans.success, true);
    assert.ok(Array.isArray(plans.data));

    const rag = await listSvc.execute(STUB_OVERVIEW_ACTOR, { format: 'rag', page: 1, limit: 5 });
    assert.ok('format' in rag && rag.format === 'rag');
    assert.match(rag.document, /# Superadmin Subscriptions Overview/);

    if (list.items.length > 0) {
      const detail = await listSvc.findDetail(STUB_OVERVIEW_ACTOR, list.items[0].id);
      assert.equal(detail.id, list.items[0].id);
      const history = await histSvc.execute(STUB_OVERVIEW_ACTOR, { subscriptionId: list.items[0].id, limit: 10 });
      assert.equal(history.subscriptionId, list.items[0].id);
    }

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
