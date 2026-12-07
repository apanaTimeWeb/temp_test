import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminDashboardOverviewService } from '../../overview-services/superadmin-dashboard-overview.service.ts';

test('dashboard-overview returns KPIs and RAG executive summary', () => {
  const service = new SuperadminDashboardOverviewService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.dashboard.overview.view'],
  };
  const json = service.getOverview(actor);
  assert.ok('activeLibraries' in json && json.activeLibraries > 0);
  const rag = service.getOverview(actor, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
});
