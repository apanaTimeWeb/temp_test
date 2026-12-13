// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-invoices-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminBillingInvoicesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { createBillingInvoicesHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-tests/harness/billing-invoices.harness.js';

test('billing-invoices lists 8 seeded invoices, computes KPIs, detail ledger entries, and RAG output', async () => {
  const { orchestrator, superadminActor } = createBillingInvoicesHarness();

  const list = await orchestrator.list(superadminActor, { page: 1, limit: 10 });
  assert.ok('items' in list);
  assert.equal(list.total, 8);
  assert.equal(list.summary.paidCount, 3);
  assert.equal(list.summary.overdueCount, 1);

  const detail = await orchestrator.detail(superadminActor, 'INV-2026-0001');
  assert.equal(detail.invoice.tenant, 'Takshila Central Library');
  assert.equal(detail.ledgerEntries.length, 2);

  const rag = await orchestrator.list(superadminActor, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /# Superadmin Billing & Invoices/);
});

test('billing-invoices creates with GST calculation, issues credit note, and updates failure policy', async () => {
  const { orchestrator, stubs, superadminActor } = createBillingInvoicesHarness();

  const created = await orchestrator.create(
    superadminActor,
    {
      invoiceId: 'INV-2026-0099',
      tenant: 'Patanjali Digital Library',
      subtotal: 1000,
      discount: 100,
      taxType: 'intra',
      method: 'UPI',
      status: 'Pending',
      billingCycle: 'Monthly',
      email: 'accounts@patanjali.edu',
    },
    'idem-inv-99',
  );

  assert.equal(created.invoice.cgst, 81);
  assert.equal(created.invoice.sgst, 81);
  assert.equal(created.invoice.amount, 1062);

  const cn = await orchestrator.issueCreditNote(superadminActor, {
    invoiceId: 'INV-2026-0099',
    creditAmount: 1062,
    reason: 'Duplicate billing correction',
  });
  assert.equal(cn.invoice.status, 'Refunded');
  assert.ok(cn.invoice.creditNoteId?.startsWith('CN-2026-'));

  const policy = await orchestrator.updateFailurePolicy(superadminActor, {
    maxRetries: 5,
    retryIntervalHours: 12,
    graceDaysBeforeSuspension: 10,
    autoSuspendOnFinalFailure: false,
    notifyWhatsappOnFailure: true,
    notifyEmailOnFailure: true,
  });
  assert.equal(policy.maxRetries, 5);
  assert.ok(stubs.auditLog.length >= 3);
});

test('billing-invoices search repository fails closed without runtime DDL and parenthesizes soft-delete filter', async () => {
  const uninitRepo = new SuperadminBillingInvoicesSearchRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.allAsync(), SuperadminBillingInvoicesInternalException);

  const unseededRepo = new SuperadminBillingInvoicesSearchRepository();
  await assert.rejects(() => unseededRepo.allAsync(), SuperadminBillingInvoicesInternalException);

  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const repo = new SuperadminBillingInvoicesSearchRepository({
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      return [];
    },
  } as unknown as DataSource);

  const found = await repo.findByIdOrNumberAsync('INV-2026-0001');
  assert.equal(found, null);
  assert.match(captured[0].sql, /deleted_at IS NULL AND \(id = \$1 OR invoice_number = \$1\)/);
  assert.doesNotMatch(captured[0].sql, /CREATE TABLE|ALTER TABLE/i);
});
