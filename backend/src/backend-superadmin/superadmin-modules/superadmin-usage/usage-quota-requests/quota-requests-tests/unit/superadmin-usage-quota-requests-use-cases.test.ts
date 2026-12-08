import assert from 'node:assert/strict';
import test from 'node:test';
import { createUsageQuotaRequestsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-tests/harness/usage-quota-requests.harness.js';

test('usage-quota-requests lists pending, approves & rejects with KPI updates and conflict guard', () => {
  const { orchestrator, actor } = createUsageQuotaRequestsHarness();

  const approved = orchestrator.approve(actor, {
    requestId: 'qr-001',
    approvedLimit: 800,
    addonFeeMonthlyInr: 499,
    reviewNotes: 'Approved with addon fee',
  });
  assert.equal(approved.status, 'APPROVED');
  assert.equal(approved.addonFeeMonthlyInr, 499);

  assert.throws(
    () =>
      orchestrator.approve(actor, {
        requestId: 'qr-001',
        approvedLimit: 900,
        addonFeeMonthlyInr: 599,
      }),
    /ALREADY_REVIEWED/,
  );

  const rejected = orchestrator.reject(actor, {
    requestId: 'qr-002',
    rejectionReason: 'Requires Enterprise plan upgrade first.',
  });
  assert.equal(rejected.status, 'REJECTED');

  const kpis = orchestrator.kpis(actor);
  assert.equal(kpis.pendingCount, 0);
  assert.equal(kpis.approvedCount, 1);
  assert.equal(kpis.rejectedCount, 1);
  assert.equal(kpis.totalAddonMrrInr, 499);
});
