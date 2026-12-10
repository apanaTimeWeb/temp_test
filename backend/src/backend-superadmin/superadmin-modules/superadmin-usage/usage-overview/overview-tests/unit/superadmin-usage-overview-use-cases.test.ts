// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-overview-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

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
