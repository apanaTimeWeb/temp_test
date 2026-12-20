// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-overview-use-cases.test.ts.

import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateSync } from 'class-validator';

import type { DataSource } from 'typeorm';

import { SuperadminUsageOverviewFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-filter.dto.js';
import {
  SuperadminUsageOverviewInternalException,
  SuperadminUsageOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import {
  buildUsageFilterClause,
  escapeUsageLikePattern,
  mapUsagePgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.helpers.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import { createUsageOverviewHarness } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-tests/harness/usage-overview.harness.js';

test('usage-overview lists 12-resource records, computes system aggregates, detail, and RAG output', async () => {
  const { listQuery, detailQuery, summaryQuery, actor } = createUsageOverviewHarness();

  const list = await listQuery.execute(actor, { page: 1, limit: 10 });
  assert.ok('items' in list);
  assert.equal(list.total, 2);
  assert.equal(list.summary.exceededCount, 1);
  assert.equal(list.summary.warningOrCriticalCount, 1);
  assert.equal(list.summary.pendingQuotaRequestsCount, 1);

  const detail = await detailQuery.execute(actor, '20000000-0000-4000-8000-000000000002');
  assert.equal(detail.library.name, 'Nalanda Study Hub');

  const summary = await summaryQuery.execute(actor);
  assert.equal(summary.summary.totalBranchesUsed, 9);

  const rag = await listQuery.execute(actor, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /12-Resource Monitor/);
});

test('usage-overview search repository fails closed when DataSource is unavailable and not seeded', async () => {
  const repo = new SuperadminUsageOverviewSearchRepository(undefined);
  await assert.rejects(
    () => repo.allAsync(),
    (err: unknown) => err instanceof SuperadminUsageOverviewInternalException,
  );
  await assert.rejects(
    () => repo.findByIdAsync('lib-1'),
    (err: unknown) => err instanceof SuperadminUsageOverviewInternalException,
  );
});

test('usage-overview search repository fails closed when PostgreSQL query throws', async () => {
  const failingDs = {
    isInitialized: true,
    query: async () => {
      throw new Error('relation missing');
    },
  } as unknown as DataSource;
  const repo = new SuperadminUsageOverviewSearchRepository(failingDs);
  await assert.rejects(
    () => repo.listAsync({ page: 1, limit: 10 }),
    (err: unknown) =>
      err instanceof SuperadminUsageOverviewInternalException &&
      !err.message.includes('relation missing'),
  );
});

test('usage-overview escapes LIKE wildcards, maps 22P02 to 400, and validates DTO bounds', () => {
  assert.equal(escapeUsageLikePattern('50%_\\x'), '50\\%\\_\\\\x');
  const clause = buildUsageFilterClause({ search: '100%_a', planTier: 'Pro%', page: 1, limit: 10 });
  assert.match(clause.whereClause, /ESCAPE '\\'/);
  assert.equal(clause.params[0], '%100\\%\\_a%');
  assert.equal(clause.params[1], '%Pro\\%%');

  assert.throws(() => mapUsagePgError({ code: '22P02' }), SuperadminUsageOverviewValidationException);
  assert.throws(
    () => mapUsagePgError({ message: 'SECRET SQL LEAK' }),
    (err: unknown) => err instanceof SuperadminUsageOverviewInternalException && err.message === 'USAGE.OVERVIEW.QUERY_FAILED',
  );

  const dto = new SuperadminUsageOverviewFilterDto();
  dto.page = 10001;
  assert.ok(validateSync(dto).length > 0);
  dto.page = 1;
  dto.format = 'json';
  assert.equal(validateSync(dto).length, 0);
});
