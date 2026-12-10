// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-transactions-ledger-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { createTransactionsLedgerHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-tests/harness/billing-transactions-ledger.harness.js';

test('transactions-ledger aggregates gross, fees, net settled amounts, and enforces authz', async () => {
  const { queryService, actor } = createTransactionsLedgerHarness();
  const res = await queryService.execute(actor);
  assert.equal(res.projection.totalTransactions, 3);
  assert.equal(res.projection.successCount, 1);
  assert.equal(res.projection.failedCount, 1);
  assert.equal(res.projection.refundedCount, 1);
  assert.equal(res.projection.grossAmount, 5900);
  assert.equal(res.projection.totalFees, 118);
  assert.equal(res.projection.netSettledAmount, 5782);

  await assert.rejects(
    () => queryService.execute({ ...actor, roleId: 'MEMBER' }),
    /FORBIDDEN/,
  );
});
