import assert from 'node:assert/strict';
import test from 'node:test';
import { createOutstandingRevenueReportsHarness } from '../harness/billing-outstanding-revenue-reports.harness.ts';

test('outstanding-revenue-reports computes aging buckets and blocks unauthorized actors', async () => {
  const { queryService, actor } = createOutstandingRevenueReportsHarness();
  const res = await queryService.execute(actor);
  assert.equal(res.projection.overdueAccountsCount, 3);
  assert.equal(res.projection.totalOutstandingAmount, 5400);
  assert.equal(res.projection.bucket0To7Days, 2360);
  assert.equal(res.projection.bucket8To30Days, 680);
  assert.equal(res.projection.bucket31To60Days, 2360);

  await assert.rejects(
    () => queryService.execute({ ...actor, permissions: [] }),
    /FORBIDDEN/,
  );
});
