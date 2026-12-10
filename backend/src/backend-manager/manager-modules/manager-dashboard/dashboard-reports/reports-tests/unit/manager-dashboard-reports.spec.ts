// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-dashboard-reports (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERDASHBOARDREPORTS_8_STATES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-tests/fixtures/manager-dashboard-reports-8states.fixture.js';
import { createManagerDashboardReportsHarness } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-tests/harness/manager-dashboard-reports.harness.js';
import { mapManagerDashboardReportsListToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-mappers/manager-dashboard-reports-rag.mapper.js';

describe('ManagerDashboardReports unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERDASHBOARDREPORTS_8_STATES).length, 8);
    assert.equal(MANAGERDASHBOARDREPORTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerDashboardReportsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerDashboardReportsListToRag(MANAGERDASHBOARDREPORTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-dashboard-reports');
    assert.equal('email' in rag[0].metadata, false);
  });

});
