// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-quota-requests-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminUsageQuotaRequestsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.js';
import { SuperadminUsageQuotaRequestsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-search.repository.js';
import { createUsageQuotaRequestsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-tests/harness/usage-quota-requests.harness.js';

test('usage-quota-requests lists pending, approves & rejects with KPI updates and conflict guard', async () => {
  const { orchestrator, actor } = createUsageQuotaRequestsHarness();

  const approved = await orchestrator.approve(actor, {
    requestId: 'qr-001',
    approvedLimit: 800,
    addonFeeMonthlyInr: 499,
    reviewNotes: 'Approved with addon fee',
  });
  assert.equal(approved.status, 'APPROVED');
  assert.equal(approved.addonFeeMonthlyInr, 499);

  await assert.rejects(
    async () =>
      orchestrator.approve(actor, {
        requestId: 'qr-001',
        approvedLimit: 900,
        addonFeeMonthlyInr: 599,
      }),
    /ALREADY_REVIEWED/,
  );

  const rejected = await orchestrator.reject(actor, {
    requestId: 'qr-002',
    rejectionReason: 'Requires Enterprise plan upgrade first.',
  });
  assert.equal(rejected.status, 'REJECTED');

  const kpis = await orchestrator.kpis(actor);
  assert.equal(kpis.pendingCount, 0);
  assert.equal(kpis.approvedCount, 1);
  assert.equal(kpis.rejectedCount, 1);
  assert.equal(kpis.totalAddonMrrInr, 499);
});

test('usage-quota-requests repository fails closed when DataSource is unavailable and not seeded', async () => {
  const repo = new SuperadminUsageQuotaRequestsSearchRepository(undefined);
  await assert.rejects(
    () => repo.allAsync(),
    (err: unknown) => err instanceof SuperadminUsageQuotaRequestsInternalException,
  );
  await assert.rejects(
    () => repo.findByIdAsync('qr-001'),
    (err: unknown) => err instanceof SuperadminUsageQuotaRequestsInternalException,
  );
});

test('usage-quota-requests repository fails closed when PostgreSQL query throws', async () => {
  const failingDs = {
    isInitialized: true,
    query: async () => {
      throw new Error('relation missing');
    },
  } as unknown as DataSource;
  const repo = new SuperadminUsageQuotaRequestsSearchRepository(failingDs);
  await assert.rejects(
    () => repo.listAsync('PENDING'),
    (err: unknown) => err instanceof SuperadminUsageQuotaRequestsInternalException,
  );
});
