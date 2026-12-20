// RESPONSIBILITY: Executable unit tests verifying transactions-ledger projection normalization, SQL filter pushdown, exact BigInt math, non-fake defaults, and invoiceNumber resolution.
// FLOW: Test runner -> SuperadminBillingTransactionsLedgerQueryService & ReadRepository & domain helpers

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  computeGatewayFeePaise,
  computeNetAmountPaise,
  computeTransactionsLedgerProjection,
  fromMinorPaise,
  toMinorPaise,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-domain/superadmin-billing-transactions-ledger-read-model.domain.js';
import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';
import { createTransactionsLedgerHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-tests/harness/billing-transactions-ledger.harness.js';

test('readRepository normalizes case-insensitive method/gateway/status, maps failureReason, avoids fake UTR/tenant, and formats ISO date', async () => {
  const ds = {
    isInitialized: true,
    query: async () => [
      {
        id: 'uuid-1',
        updated_at: '2026-12-15T10:00:00.000Z',
        invoice_number: 'INV-2026-0042',
        invoice_date: '2026-12-15',
        tenant: 'Takshila Central Library',
        amount: '5000.00',
        method: 'net banking',
        gateway: 'RAZORPAY',
        status: 'OVERDUE',
        utr: null,
        failure_reason: 'INSUFFICIENT_FUNDS',
      },
      {
        id: 'uuid-2',
        updated_at: '2026-12-16T08:30:00.000Z',
        invoice_number: 'INV-2026-0043',
        invoice_date: '',
        tenant: null,
        amount: '1180.00',
        method: 'BANK TRANSFER',
        gateway: 'stripe',
        status: 'paid',
        utr: '  UTR998877  ',
      },
    ],
  } as unknown as DataSource;

  const repo = new SuperadminBillingTransactionsLedgerReadRepository(ds);
  const rows = await repo.listTransactions();

  assert.equal(rows.length, 2);
  assert.equal(rows[0].invoiceId, 'INV-2026-0042');
  assert.equal(rows[0].method, 'Netbanking');
  assert.equal(rows[0].gateway, 'Razorpay');
  assert.equal(rows[0].status, 'Failed');
  assert.equal(rows[0].utr, '');
  assert.equal(rows[0].failureReason, 'INSUFFICIENT_FUNDS');
  assert.equal(rows[0].date, '2026-12-15');

  assert.equal(rows[1].invoiceId, 'INV-2026-0043');
  assert.equal(rows[1].tenant, '');
  assert.equal(rows[1].date, '2026-12-16');
  assert.equal(rows[1].method, 'Direct Transfer');
  assert.equal(rows[1].gateway, 'Stripe');
  assert.equal(rows[1].status, 'Success');
  assert.equal(rows[1].fee, 24);
  assert.equal(rows[1].netAmount, 1156);
  assert.equal(rows[1].utr, 'UTR998877');
  assert.equal(rows[1].failureReason, undefined);
});

test('readRepository pushes parameterized filters into SQL query with deleted_at IS NULL', async () => {
  let capturedSql = '';
  let capturedParams: unknown[] = [];
  const ds = {
    isInitialized: true,
    query: async (sql: string, params: unknown[]) => {
      capturedSql = sql;
      capturedParams = params;
      return [];
    },
  } as unknown as DataSource;

  const repo = new SuperadminBillingTransactionsLedgerReadRepository(ds);
  const rows = await repo.listTransactions({
    status: 'Success',
    gateway: 'Stripe',
    method: 'Card',
  });

  assert.deepEqual(rows, []);
  assert.match(capturedSql, /deleted_at IS NULL/);
  assert.match(capturedSql, /LOWER\(TRIM\(COALESCE\(status, ''\)\)\) IN \('paid', 'success'\)/);
  assert.match(capturedSql, /LOWER\(TRIM\(COALESCE\(gateway, ''\)\)\) = \$1/);
  assert.match(capturedSql, /LOWER\(TRIM\(COALESCE\(method, ''\)\)\) = 'card'/);
  assert.deepEqual(capturedParams, ['stripe']);
});

test('domain BigInt paise helpers avoid IEEE-754 drift and handle edge values safely', () => {
  assert.equal(toMinorPaise('0.10') + toMinorPaise('0.20'), 30n);
  assert.equal(fromMinorPaise(toMinorPaise('0.10') + toMinorPaise('0.20')), 0.3);
  assert.equal(toMinorPaise(null), 0n);
  assert.equal(toMinorPaise(''), 0n);
  assert.equal(toMinorPaise(Number.NaN), 0n);
  assert.equal(toMinorPaise('not-a-number'), 0n);
  assert.equal(computeGatewayFeePaise(0n), 0n);
  assert.equal(computeGatewayFeePaise(-500n), 0n);
  assert.equal(fromMinorPaise(computeGatewayFeePaise(toMinorPaise('17700.00'))), 354);
  assert.equal(fromMinorPaise(computeNetAmountPaise(100n, 500n)), 0);

  const projection = computeTransactionsLedgerProjection([
    {
      id: 'T1',
      invoiceId: 'I1',
      tenant: 'A',
      date: '2026-12-01',
      amount: 0.1,
      fee: 0.01,
      netAmount: 0.09,
      method: 'UPI',
      gateway: 'Razorpay',
      utr: '',
      status: 'Success',
    },
    {
      id: 'T2',
      invoiceId: 'I2',
      tenant: 'B',
      date: '2026-12-01',
      amount: 0.2,
      fee: 0.02,
      netAmount: 0.18,
      method: 'UPI',
      gateway: 'Razorpay',
      utr: '',
      status: 'Success',
    },
  ]);

  assert.equal(projection.grossAmount, 0.3);
  assert.equal(projection.totalFees, 0.03);
  assert.equal(projection.netSettledAmount, 0.27);
});

test('queryService filters by gateway and method accurately', async () => {
  const { queryService, actor } = createTransactionsLedgerHarness();
  const res = await queryService.execute(actor, { gateway: 'Razorpay', method: 'UPI' });
  assert.equal(res.projection.totalTransactions, 1);
  assert.ok(res.projection.items.every((item) => item.gateway === 'Razorpay' && item.method === 'UPI'));
});
