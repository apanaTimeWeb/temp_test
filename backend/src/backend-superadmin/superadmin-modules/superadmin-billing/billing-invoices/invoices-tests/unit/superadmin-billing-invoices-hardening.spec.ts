// RESPONSIBILITY: Unit regression tests verifying atomic TX writes, SQL optimistic locking 409, idempotency payload mismatch 409, credit-note > balanceDue rejection, exact paise math, LIKE escaping, no fake GSTIN, and fail-closed ledger read repo.
// FLOW: node --test -> superadmin-billing-invoices-hardening.spec.ts

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminAccountingFinancialLedgerInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-exceptions/superadmin-accounting-financial-ledger-exceptions.js';
import { SuperadminAccountingFinancialLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.js';
import {
  computeGstSplit,
  subtractAmountsExact,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { createBillingInvoicesHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-tests/harness/billing-invoices.harness.js';

test('exact minor-unit arithmetic prevents floating-point drift on GST and subtraction', () => {
  assert.equal(subtractAmountsExact(10.3, 10.1), 0.2);
  const split = computeGstSplit({ subtotal: 100.1, discount: 0.1, taxType: 'intra' });
  assert.equal(split.taxableAmount, 100);
  assert.equal(split.cgst, 9);
  assert.equal(split.sgst, 9);
  assert.equal(split.totalAmount, 118);
});

test('create rejects idempotency-key reuse with different payload and never fabricates GSTIN', async () => {
  const { orchestrator, superadminActor } = createBillingInvoicesHarness();
  const basePayload = {
    invoiceId: 'INV-2026-8801',
    tenant: 'Nalanda Study Hub',
    subtotal: 1000,
    discount: 0,
    taxType: 'intra' as const,
    method: 'UPI',
    status: 'Pending' as const,
    billingCycle: 'Monthly' as const,
  };

  const created = await orchestrator.create(superadminActor, basePayload, 'idem-fixed-key-1');
  assert.equal(created.invoice.gst, '');

  const replay = await orchestrator.create(superadminActor, basePayload, 'idem-fixed-key-1');
  assert.equal(replay.invoice.id, created.invoice.id);

  await assert.rejects(
    () =>
      orchestrator.create(
        superadminActor,
        { ...basePayload, invoiceId: 'INV-2026-8802', subtotal: 2000 },
        'idem-fixed-key-1',
      ),
    /IDEMPOTENCY_PAYLOAD_MISMATCH/,
  );
});

test('credit note rejects amounts exceeding remaining balanceDue', async () => {
  const { orchestrator, superadminActor } = createBillingInvoicesHarness();
  await orchestrator.create(superadminActor, {
    invoiceId: 'INV-2026-8810',
    tenant: 'Taxila Reading Room',
    subtotal: 1000,
    discount: 0,
    taxType: 'inter',
    method: 'UPI',
    status: 'Pending',
    billingCycle: 'Monthly',
  });

  await orchestrator.issueCreditNote(superadminActor, {
    invoiceId: 'INV-2026-8810',
    creditAmount: 700,
    reason: 'Partial adjustment one',
  });

  await assert.rejects(
    () =>
      orchestrator.issueCreditNote(superadminActor, {
        invoiceId: 'INV-2026-8810',
        creditAmount: 600,
        reason: 'Second adjustment exceeding balance',
      }),
    SuperadminBillingInvoicesValidationException,
  );
});

test('saveWithAuditAndOutboxAsync enforces SQL optimistic locking and escapes LIKE wildcards', async () => {
  const txCalls: Array<{ sql: string; params?: unknown[] }> = [];
  const conflictDs = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      txCalls.push({ sql, params });
      if (sql.includes('AS total')) return [{ total: 0 }];
      return [];
    },
    transaction: async <T>(fn: (m: { query: (sql: string, params?: unknown[]) => Promise<unknown> }) => Promise<T>) =>
      fn({
        query: async (sql: string, params?: unknown[]) => {
          txCalls.push({ sql, params });
          if (sql.startsWith('UPDATE public.superadmin_billing_invoices_records')) return [];
          return [];
        },
      }),
  } as unknown as DataSource;

  const repo = new SuperadminBillingInvoicesSearchRepository(conflictDs);
  await assert.rejects(
    () =>
      repo.saveWithAuditAndOutboxAsync({
        record: {
          id: '11111111-1111-4111-8111-111111111111',
          invoiceNumber: 'INV-2026-0001',
          libraryId: '22222222-2222-4222-8222-222222222222',
          tenant: 'Test',
          date: '2026-12-20',
          amount: 100, subtotal: 100, discount: 0, cgst: 0, sgst: 0, igst: 0,
          taxType: 'intra', status: 'Pending', method: 'UPI', gst: '',
          billingCycle: 'Monthly', paidAmount: 0, balanceDue: 100,
          retryCount: 0, webhookVerified: false, items: [], revision: 2,
          updatedAt: '2026-12-20T00:00:00.000Z',
        },
        expectedRevision: 1,
        actorId: '33333333-3333-4333-8333-333333333333',
        actorRole: 'SUPERADMIN',
        operation: 'BILLING.INVOICE.UPDATED',
        entityType: 'billing_invoice',
        payload: { revision: 2 },
      }),
    SuperadminBillingInvoicesConflictException,
  );

  const updateCall = txCalls.find((c) => c.sql.startsWith('UPDATE public.superadmin_billing_invoices_records'));
  assert.ok(updateCall?.params?.length === 12);
  assert.equal(updateCall?.params?.[11], 1);

  await repo.listAsync({ search: '50%_inv\\x', page: 1, limit: 10 });
  const listCall = txCalls.find((c) => c.sql.includes('LIMIT $6::int OFFSET $7::int'));
  assert.ok(listCall?.sql.includes("ESCAPE '\\'"));
  assert.equal(listCall?.params?.[0], '%50\\%\\_inv\\\\x%');
});

test('financial ledger read repository fails closed when uninitialized and unseeded', async () => {
  const uninit = new SuperadminAccountingFinancialLedgerReadRepository();
  await assert.rejects(
    () => uninit.listJournalsAsync({ page: 1, limit: 20 }),
    SuperadminAccountingFinancialLedgerInternalException,
  );
});
