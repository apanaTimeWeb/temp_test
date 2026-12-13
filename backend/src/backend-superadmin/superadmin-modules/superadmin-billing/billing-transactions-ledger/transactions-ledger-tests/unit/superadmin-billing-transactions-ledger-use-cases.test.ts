// RESPONSIBILITY: Behavioral unit tests for billing-transactions-ledger aggregations, filtering, fail-closed repository, and RAG mapper.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminTransactionsLedgerInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-exceptions/superadmin-billing-transactions-ledger-exceptions.js';
import { SuperadminBillingTransactionsLedgerRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-mappers/superadmin-billing-transactions-ledger-rag.mapper.js';
import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';
import { createTransactionsLedgerHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-tests/harness/billing-transactions-ledger.harness.js';

test('transactions-ledger aggregates gross, fees, net settled amounts, filters by status, and enforces authz', async () => {
  const { queryService, actor } = createTransactionsLedgerHarness();
  const res = await queryService.execute(actor);
  assert.equal(res.projection.totalTransactions, 3);
  assert.equal(res.projection.successCount, 1);
  assert.equal(res.projection.failedCount, 1);
  assert.equal(res.projection.refundedCount, 1);
  assert.equal(res.projection.grossAmount, 5900);
  assert.equal(res.projection.totalFees, 118);
  assert.equal(res.projection.netSettledAmount, 5782);

  const filtered = await queryService.execute(actor, { status: 'Success' });
  assert.equal(filtered.projection.totalTransactions, 1);
  assert.equal(filtered.projection.successCount, 1);

  await assert.rejects(
    () => queryService.execute({ ...actor, roleId: 'MEMBER' }),
    /FORBIDDEN/,
  );
});

test('transactions-ledger read repository fails closed when DataSource unavailable or unseeded and projects PostgreSQL rows', async () => {
  const unseededRepo = new SuperadminBillingTransactionsLedgerReadRepository();
  await assert.rejects(() => unseededRepo.listTransactions(), SuperadminTransactionsLedgerInternalException);

  const uninitRepo = new SuperadminBillingTransactionsLedgerReadRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.listTransactions(), SuperadminTransactionsLedgerInternalException);

  const repo = new SuperadminBillingTransactionsLedgerReadRepository({
    isInitialized: true,
    query: async () => [
      {
        id: '00000000-0000-4000-8000-000000000001',
        updated_at: '2026-12-13T10:00:00.000Z',
        payload: { id: 'inv-1', tenant: 'Takshila', amount: 1000, method: 'UPI', gateway: 'Razorpay', status: 'Paid' },
      },
    ],
  } as unknown as DataSource);

  const rows = await repo.listTransactions();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].amount, 1000);
  assert.equal(rows[0].fee, 20);
  assert.equal(rows[0].netAmount, 980);
  assert.equal(rows[0].status, 'Success');
});

test('transactions-ledger RAG mapper formats compact output', () => {
  const doc = SuperadminBillingTransactionsLedgerRagMapper.toRagDocument([{ grossAmount: 5900 }]);
  assert.equal(doc.format, 'rag');
  assert.equal(doc.total, 1);
  assert.match(doc.document, /5900/);
});
