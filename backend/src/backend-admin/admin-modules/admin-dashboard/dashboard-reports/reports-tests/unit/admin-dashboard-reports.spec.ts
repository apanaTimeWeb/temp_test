// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-dashboard-reports (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINDASHBOARDREPORTS_8_STATES } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-tests/fixtures/admin-dashboard-reports-8states.fixture.js';
import { createAdminDashboardReportsHarness } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-tests/harness/admin-dashboard-reports.harness.js';
import { mapAdminDashboardReportsListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-mappers/admin-dashboard-reports-rag.mapper.js';

describe('AdminDashboardReports unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINDASHBOARDREPORTS_8_STATES).length, 8);
    assert.equal(ADMINDASHBOARDREPORTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminDashboardReportsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminDashboardReportsListToRag(ADMINDASHBOARDREPORTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-dashboard-reports');
    assert.equal('email' in rag[0].metadata, false);
  });

});
