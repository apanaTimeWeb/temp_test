// RESPONSIBILITY: Superadmin module artifact for superadmin-dashboard-overview-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';

test('dashboard-overview returns KPIs and RAG executive summary', async () => {
  const service = new SuperadminDashboardOverviewService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.dashboard.overview.view'],
  };
  const json = await service.getOverview(actor);
  assert.ok('activeLibraries' in json && typeof json.activeLibraries === 'number' && json.activeLibraries >= 0);
  const rag = await service.getOverview(actor, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
});
