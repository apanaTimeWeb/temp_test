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
        recentLibRows: [
          {
            id: 'lib-1',
            name: 'Apex Library',
            owner_name: 'Asha Rao',
            city: 'Pune',
            status: 'ACTIVE',
            plan_name: 'Pro',
            created_at: '2026-12-01T00:00:00.000Z',
            branch_count: 2,
            total_seats: 240,
          },
        ],
        pendingBranchRows: [],
        recentBranchRows: [
          {
            id: 'br-1',
            name: 'Main Branch',
            city: 'Pune',
            capacity: 120,
            status: 'ACTIVE',
            created_at: '2026-12-01T00:00:00.000Z',
            library_name: 'Apex Library',
            manager_name: 'Vikram Kulkarni',
          },
        ],
        openTicketRows: [],
        loginRows: [
          {
            id: 'log-1',
            email: 'admin@apex.in',
            display_name: 'Asha Rao',
            library_name: 'Apex Library',
            ip_address: '198.51.100.2',
            device: 'Chrome',
            browser: 'macOS',
            status: 'FAILED',
            created_at: '2026-12-10T10:00:00.000Z',
          },
        ],
        auditRows: [],
        failedInvoiceRows: [
          {
            id: 'inv-12345678',
            library_name: 'Apex Library',
            amount_minor: 499900,
            currency: 'INR',
            payment_status: 'FAILED',
            updated_at: '2026-12-10T11:00:00.000Z',
          },
        ],
        expiringSubRows: [],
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
  assert.equal(json.recentLibraries[0]?.students, 240);
  assert.equal(json.recentBranches[0]?.manager, 'Vikram Kulkarni');
  assert.equal(json.adminLogins[0]?.ipAddress, '198.51.100.2');
  assert.equal(json.adminLogins[0]?.libraryName, 'Apex Library');
  assert.ok(json.alerts.some((a) => a.type === 'payment_failure'));
  assert.ok(json.alerts.some((a) => a.type === 'failed_login'));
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
