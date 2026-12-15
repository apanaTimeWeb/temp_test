// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-dashboard-overview (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINDASHBOARDOVERVIEW_8_STATES } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-tests/fixtures/admin-dashboard-overview-8states.fixture.js';
import { createAdminDashboardOverviewHarness } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-tests/harness/admin-dashboard-overview.harness.js';
import { mapAdminDashboardOverviewListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview-rag.mapper.js';
import { AdminDashboardOverviewRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview.repository.js';
import { AdminDashboardOverviewService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-services/admin-dashboard-overview.service.js';
import { AdminDashboardOverviewValidationException } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-exceptions/admin-dashboard-overview.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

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

  it('fails closed on missing libraryId and binds tenant + branchId predicates for overview KPIs', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        return [{
          total_members: 10,
          active_members: 8,
          expiring_members: 2,
          total_seats: 20,
          occupied_seats: 15,
          free_seats: 4,
          maintenance_seats: 1,
          total_lockers: 5,
          occupied_lockers: 3,
          monthly_revenue_minor: '150000',
          monthly_expense_minor: '25000',
          pending_dues_minor: '5000',
          open_complaints: 1,
          open_enquiries: 4,
          unread_notifications: 2,
        }];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminDashboardOverviewRepository();
    const service = new AdminDashboardOverviewService(mockDs, repo);

    await assert.rejects(
      () => service.getOverview(undefined),
      AdminDashboardOverviewValidationException,
    );

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const res = await service.getOverview(libraryId, branchId, 'custom', '2026-06-01', '2026-06-30');
    assert.equal(res.data.monthlyRevenueMinor, '150000');
    assert.equal(res.data.currency, 'INR');
    assert.equal(queries[0]?.params[0], libraryId);
    assert.equal(queries[0]?.params[1], branchId);
    assert.equal(queries[0]?.params[2], '2026-06-01');
    assert.equal(queries[0]?.params[3], '2026-06-30');
  });

  it('validates custom date range ordering and aggregates branch summary with real expenses and renewalRate', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const mockManager = {
      query: async () => [
        {
          branch_id: branchId,
          branch_name: 'Karol Bagh Central',
          city: 'New Delhi',
          manager_name: 'Vikram Singh',
          active_members: 45,
          renewal_rate: 90,
          occupied_seats: 40,
          total_seats: 50,
          revenue_minor: '4500000',
          expenses_minor: '1200000',
          open_complaints: 1,
          currency: 'USD',
        },
      ],
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const service = new AdminDashboardOverviewService(mockDs, new AdminDashboardOverviewRepository());

    await assert.rejects(
      () => service.getOverview(libraryId, branchId, 'custom', '2026-06-30', '2026-06-01'),
      AdminDashboardOverviewValidationException,
    );

    const summary = await service.getBranchSummary(libraryId, 'today', branchId);
    assert.equal(summary.data.currency, 'USD');
    assert.equal(summary.data.branchSummary[0]?.branchName, 'Karol Bagh Central');
    assert.equal(summary.data.branchSummary[0]?.city, 'New Delhi');
    assert.equal(summary.data.branchSummary[0]?.managerName, 'Vikram Singh');
    assert.equal(summary.data.branchSummary[0]?.expensesMinor, '1200000');
    assert.equal(summary.data.branchSummary[0]?.renewalRate, 90);
    assert.equal(summary.data.branchSummary[0]?.openComplaints, 1);
  });
});
