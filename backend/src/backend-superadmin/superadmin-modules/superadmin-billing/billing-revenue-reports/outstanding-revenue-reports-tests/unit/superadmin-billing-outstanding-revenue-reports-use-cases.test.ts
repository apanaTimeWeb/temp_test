// RESPONSIBILITY: Behavioral unit tests for billing-outstanding-revenue-reports aging buckets, filtering, fail-closed repository, and RAG mapper.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminOutstandingRevenueReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';
import { SuperadminBillingOutstandingRevenueReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-rag.mapper.js';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.js';
import { createOutstandingRevenueReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-tests/harness/billing-outstanding-revenue-reports.harness.js';

test('outstanding-revenue-reports computes aging buckets, filters by status/bucket, and blocks unauthorized actors', async () => {
  const { queryService, actor } = createOutstandingRevenueReportsHarness();
  const res = await queryService.execute(actor);
  assert.equal(res.projection.overdueAccountsCount, 3);
  assert.equal(res.projection.totalOutstandingAmount, 5400);
  assert.equal(res.projection.bucket0To7Days, 2360);
  assert.equal(res.projection.bucket8To30Days, 680);
  assert.equal(res.projection.bucket31To60Days, 2360);

  const filtered = await queryService.execute(actor, { agingBucket: '8-30d' });
  assert.equal(filtered.projection.overdueAccountsCount, 1);
  assert.equal(filtered.projection.totalOutstandingAmount, 680);

  await assert.rejects(
    () => queryService.execute({ ...actor, permissions: [] }),
    /FORBIDDEN/,
  );
});

test('outstanding-revenue-reports read repository prefers balanceDue and fails closed when DataSource unavailable or unseeded', async () => {
  const unseededRepo = new SuperadminBillingOutstandingRevenueReportsReadRepository();
  await assert.rejects(() => unseededRepo.listOutstanding(), SuperadminOutstandingRevenueReportsInternalException);

  const uninitRepo = new SuperadminBillingOutstandingRevenueReportsReadRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.listOutstanding(), SuperadminOutstandingRevenueReportsInternalException);

  const mockDs = {
    isInitialized: true,
    query: async () => [
      {
        id: 'inv-1',
        updated_at: new Date().toISOString(),
        library_id: 'lib-1',
        tenant: 'Takshila',
        due_date: new Date().toISOString(),
        amount: 1000,
        balance_due: 400,
        status: 'Partially Paid',
      },
    ],
  } as unknown as DataSource;

  const repo = new SuperadminBillingOutstandingRevenueReportsReadRepository(mockDs);
  const rows = await repo.listOutstanding();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].outstandingAmount, 400);
  assert.equal(rows[0].status, 'Partially Paid');
});

test('outstanding-revenue-reports RAG mapper formats compact PII-free output', () => {
  const doc = SuperadminBillingOutstandingRevenueReportsRagMapper.toRagDocument([
    { tenant: 'Takshila', outstandingAmount: 400, contact: 'secret@library.test', phone: '9999999999' },
  ]);
  assert.equal(doc.format, 'rag');
  assert.equal(doc.total, 1);
  assert.match(doc.document, /Takshila/);
  assert.ok(!doc.document.includes('secret@library.test'));
  assert.ok(!doc.document.includes('9999999999'));
});
