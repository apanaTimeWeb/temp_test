// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-dashboard-overview (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINDASHBOARDOVERVIEW_8_STATES } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-tests/fixtures/admin-dashboard-overview-8states.fixture.js';
import { createAdminDashboardOverviewHarness } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-tests/harness/admin-dashboard-overview.harness.js';
import { mapAdminDashboardOverviewListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview-rag.mapper.js';

describe('AdminDashboardOverview unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINDASHBOARDOVERVIEW_8_STATES).length, 8);
    assert.equal(ADMINDASHBOARDOVERVIEW_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminDashboardOverviewHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminDashboardOverviewListToRag(ADMINDASHBOARDOVERVIEW_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-dashboard-overview');
    assert.equal('email' in rag[0].metadata, false);
  });

});
