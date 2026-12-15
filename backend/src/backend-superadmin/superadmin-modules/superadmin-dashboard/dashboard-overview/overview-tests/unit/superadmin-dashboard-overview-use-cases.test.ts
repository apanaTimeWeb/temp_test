// RESPONSIBILITY: Behavioral unit tests for dashboard-overview KPIs, RAG projection, RBAC, and fail-closed repository.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminDashboardOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview-exceptions.js';
import { SuperadminDashboardOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-read.repository.js';
import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';

function createMockReadRepository(capturedSinceDates?: Array<Date | null | undefined>): SuperadminDashboardOverviewReadRepository {
  return {
    isDatabaseReady: () => true,
    fetchOverviewSnapshot: async (sinceDate?: Date | null) => {
      capturedSinceDates?.push(sinceDate);
      return {
        dbLatencyMs: 7,
        libStats: { total: 5, active: 4, suspended: 1 },
        branchStats: { total: 12, active: 10 },
        adminStats: { total: 4 },
        staffStats: { total: 18 },
        subStats: { active: 4, mrr_inr: 25000 },
        ticketStats: { active: 2 },
        sessionStats: { active: 9 },
        recentLibRows: [],
        pendingBranchRows: [],
        recentBranchRows: [],
        openTicketRows: [],
        loginRows: [],
        auditRows: [],
      };
    },
  } as unknown as SuperadminDashboardOverviewReadRepository;
}

test('dashboard-overview returns KPIs, RAG executive summary, and enforces RBAC', async () => {
  const capturedSinceDates: Array<Date | null | undefined> = [];
  const service = new SuperadminDashboardOverviewService(createMockReadRepository(capturedSinceDates));
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.dashboard.overview.view'],
  };

  const json = await service.getOverview(actor, 'json', '7d');
  assert.ok('activeLibraries' in json);
  assert.equal(json.activeLibraries, 4);
  assert.equal(json.totalMrrInr, 25000);
  assert.equal(json.systemHealthScore, 100);
  assert.equal(json.infraHealth.dbReadLatency, '7 ms');
  assert.ok(capturedSinceDates[0] instanceof Date);

  const rag = await service.getOverview(actor, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /Active Libraries: 4/);

  await assert.rejects(
    () => service.getOverview({ actorId: 'viewer-1', roleId: 'VIEWER', permissions: [] }),
    (err: unknown) => err instanceof Error && err.message.includes('DASHBOARD.OVERVIEW.FORBIDDEN'),
  );
});

test('dashboard-overview read repository fails closed when DataSource is uninitialized or query fails', async () => {
  const uninitRepo = new SuperadminDashboardOverviewReadRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.fetchOverviewSnapshot(), SuperadminDashboardOverviewInternalException);

  const failingRepo = new SuperadminDashboardOverviewReadRepository({
    isInitialized: true,
    query: async () => {
      throw new Error('connection refused');
    },
  } as unknown as DataSource);
  await assert.rejects(() => failingRepo.fetchOverviewSnapshot(), SuperadminDashboardOverviewInternalException);
});
