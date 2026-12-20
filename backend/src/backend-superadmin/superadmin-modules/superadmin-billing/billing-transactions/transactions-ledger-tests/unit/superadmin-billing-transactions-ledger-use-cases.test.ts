// RESPONSIBILITY: Behavioral unit tests for billing-transactions-ledger aggregations, RBAC, fail-closed repository, sanitized errors, controller interceptor metadata, and PII-free RAG mapper.

import assert from 'node:assert/strict';
import test from 'node:test';

import { INTERCEPTORS_METADATA } from '@nestjs/common/constants.js';
import type { DataSource } from 'typeorm';

import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { SuperadminBillingTransactionsLedgerQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-controllers/superadmin-billing-transactions-ledger-query.controller.js';
import {
  SuperadminTransactionsLedgerForbiddenException,
  SuperadminTransactionsLedgerInternalException,
  SuperadminTransactionsLedgerValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-exceptions/superadmin-billing-transactions-ledger-exceptions.js';
import { SuperadminBillingTransactionsLedgerRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-mappers/superadmin-billing-transactions-ledger-rag.mapper.js';
import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';
import { createTransactionsLedgerHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-tests/harness/billing-transactions-ledger.harness.js';

test('transactions-ledger aggregates gross, fees, net settled amounts, filters by status, and enforces RBAC', async () => {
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

  await assert.rejects(
    () => queryService.execute({ ...actor, permissions: [] }),
    /FORBIDDEN/,
  );
});

test('transactions-ledger read repository fails closed and sanitizes PostgreSQL errors', async () => {
  const unseededRepo = new SuperadminBillingTransactionsLedgerReadRepository();
  await assert.rejects(() => unseededRepo.listTransactions(), SuperadminTransactionsLedgerInternalException);

  const uninitRepo = new SuperadminBillingTransactionsLedgerReadRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.listTransactions(), SuperadminTransactionsLedgerInternalException);

  const failingRepo = new SuperadminBillingTransactionsLedgerReadRepository({
    isInitialized: true,
    query: async () => {
      throw new Error('SECRET_SQL_STACK password=supersecret relation missing');
    },
  } as unknown as DataSource);

  await assert.rejects(
    () => failingRepo.listTransactions(),
    (err: unknown) => {
      assert.ok(err instanceof SuperadminTransactionsLedgerInternalException);
      assert.equal(err.errorCode, 'BILLING.TRANSACTIONS_LEDGER.INTERNAL_ERROR');
      assert.doesNotMatch(err.message, /SECRET_SQL_STACK|supersecret|relation/);
      return true;
    },
  );

  const repo = new SuperadminBillingTransactionsLedgerReadRepository({
    isInitialized: true,
    query: async () => [
      {
        id: '00000000-0000-4000-8000-000000000001',
        updated_at: '2026-12-13T10:00:00.000Z',
        tenant: 'Takshila',
        amount: 1000,
        method: 'UPI',
        gateway: 'Razorpay',
        status: 'Paid',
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

test('transactions-ledger exceptions expose typed errorCode and messageKey metadata', () => {
  const forbidden = new SuperadminTransactionsLedgerForbiddenException();
  const validation = new SuperadminTransactionsLedgerValidationException();
  const internal = new SuperadminTransactionsLedgerInternalException();

  assert.equal(forbidden.errorCode, 'BILLING.TRANSACTIONS_LEDGER.FORBIDDEN');
  assert.equal(forbidden.messageKey, 'errors.forbidden');
  assert.equal(validation.errorCode, 'BILLING.TRANSACTIONS_LEDGER.VALIDATION_FAILED');
  assert.equal(validation.messageKey, 'errors.validation_failed');
  assert.equal(internal.errorCode, 'BILLING.TRANSACTIONS_LEDGER.INTERNAL_ERROR');
  assert.equal(internal.messageKey, 'errors.internal_error');
});

test('transactions-ledger RAG mapper emits KPI aggregates only and strips PII/UTR/raw items', () => {
  const doc = SuperadminBillingTransactionsLedgerRagMapper.toRagDocument([
    {
      totalTransactions: 3,
      successCount: 1,
      failedCount: 1,
      refundedCount: 1,
      grossAmount: 5900,
      totalFees: 118,
      netSettledAmount: 5782,
      items: [
        {
          id: 'TXN-SECRET',
          tenant: 'Private Library Name',
          utr: 'UTR99999999',
          phone: '9876543210',
          email: 'owner@example.com',
          failureReason: 'BANK_DECLINE_CODE',
        },
      ],
    },
  ]);

  assert.equal(doc.format, 'rag');
  assert.equal(doc.total, 1);
  assert.match(doc.document, /grossAmount=5900/);
  assert.match(doc.document, /netSettledAmount=5782/);
  assert.doesNotMatch(doc.document, /UTR99999999|Private Library Name|9876543210|owner@example\.com|BANK_DECLINE_CODE|TXN-SECRET/);
});

test('query controller binds SuperadminResponseInterceptor and supports ?format=rag', async () => {
  const interceptors = Reflect.getMetadata(
    INTERCEPTORS_METADATA,
    SuperadminBillingTransactionsLedgerQueryController,
  ) as unknown[];
  assert.ok(Array.isArray(interceptors) && interceptors.includes(SuperadminResponseInterceptor));

  const { queryService, actor } = createTransactionsLedgerHarness();
  const controller = new SuperadminBillingTransactionsLedgerQueryController(queryService);

  await assert.rejects(
    () => controller.getProjection({}, { format: 'json' }),
    /AUTH\.ACTOR_CONTEXT\.MISSING/,
  );

  const rag = await controller.getProjection(
    {
      user: {
        actorId: actor.actorId,
        roleId: actor.roleId,
        permissions: actor.permissions,
      },
    },
    { format: 'rag' },
  );

  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /grossAmount=5900/);
  assert.doesNotMatch(rag.document, /UTR600001|Takshila/);
});
