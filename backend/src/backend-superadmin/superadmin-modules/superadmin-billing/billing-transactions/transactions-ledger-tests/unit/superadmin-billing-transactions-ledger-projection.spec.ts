// RESPONSIBILITY: Executable unit tests verifying transactions-ledger projection normalization, method/status filtering, and invoiceNumber display resolution.
// FLOW: Test runner -> SuperadminBillingTransactionsLedgerQueryService & ReadRepository

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';
import { createTransactionsLedgerHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-tests/harness/billing-transactions-ledger.harness.js';

test('readRepository normalizes NetBanking, Bank Transfer, Overdue, and prefers invoiceNumber', async () => {
  const ds = {
    isInitialized: true,
    query: async () => [
      {
        id: 'uuid-1',
        updated_at: '2026-12-15T10:00:00.000Z',
        payload: {
          id: 'uuid-1',
          invoiceNumber: 'INV-2026-0042',
          tenant: 'Takshila Central Library',
          amount: 5000,
          method: 'NetBanking',
          gateway: 'Razorpay',
          status: 'Overdue',
        },
      },
      {
        id: 'uuid-2',
        updated_at: '2026-12-15T10:00:00.000Z',
        payload: {
          id: 'uuid-2',
          invoiceNumber: 'INV-2026-0043',
          tenant: 'Saraswati Study Hall',
          amount: 2000,
          method: 'Bank Transfer',
          gateway: 'Stripe',
          status: 'Pending',
        },
      },
    ],
  } as unknown as DataSource;

  const repo = new SuperadminBillingTransactionsLedgerReadRepository(ds);
  const rows = await repo.listTransactions();

  assert.equal(rows.length, 2);
  assert.equal(rows[0].invoiceId, 'INV-2026-0042');
  assert.equal(rows[0].method, 'Netbanking');
  assert.equal(rows[0].status, 'Failed');
  assert.equal(rows[1].invoiceId, 'INV-2026-0043');
  assert.equal(rows[1].method, 'Direct Transfer');
  assert.equal(rows[1].status, 'Pending');
});

test('queryService filters by gateway and method accurately', async () => {
  const { queryService, actor } = createTransactionsLedgerHarness();
  const res = await queryService.execute(actor, { gateway: 'Razorpay', method: 'UPI' });
  assert.ok(res.projection.items.every((item) => item.gateway === 'Razorpay' && item.method === 'UPI'));
});
