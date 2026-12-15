// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-dashboard-reports (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINDASHBOARDREPORTS_8_STATES } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-tests/fixtures/admin-dashboard-reports-8states.fixture.js';
import { createAdminDashboardReportsHarness } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-tests/harness/admin-dashboard-reports.harness.js';
import { mapAdminDashboardReportsListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-mappers/admin-dashboard-reports-rag.mapper.js';
import { AdminDashboardReportsRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-repositories/admin-dashboard-reports.repository.js';
import { AdminDashboardReportsService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-services/admin-dashboard-reports.service.js';
import { AdminDashboardReportsValidationException } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-exceptions/admin-dashboard-reports.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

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

  it('fails closed on invalid libraryId/range and computes BigInt netProfitMinor accurately', async () => {
    const mockManager = {
      query: async (sql: string) => {
        if (sql.includes('total_revenue_minor')) {
          return [{ total_revenue_minor: '9007199254740993', total_expense_minor: '1000000000000000', currency_code: 'USD' }];
        }
        if (sql.includes('FROM public.branches b')) {
          return [{ branch_id: '22222222-2222-4222-8222-222222222222', branch_name: 'Karol Bagh', active_members: 40, occupied_seats: 30, total_seats: 50, revenue_minor: '500000', expense_minor: '125000' }];
        }
        if (sql.includes('exited_members')) {
          return [{ month_key: '2026-06', revenue_minor: '500000', expense_minor: '125000', new_members: 8, exited_members: 2 }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminDashboardReportsRepository();
    const service = new AdminDashboardReportsService(mockDs, repo);

    await assert.rejects(() => service.getReports(undefined), AdminDashboardReportsValidationException);
    const libraryId = '11111111-1111-4111-8111-111111111111';
    await assert.rejects(() => service.getReports(libraryId, undefined, 'invalidRange'), AdminDashboardReportsValidationException);

    const res = await service.getReports(libraryId, undefined, 'last3Months');
    assert.equal(res.data.totalRevenueMinor, '9007199254740993');
    assert.equal(res.data.totalExpenseMinor, '1000000000000000');
    assert.equal(res.data.netProfitMinor, '8007199254740993');
    assert.equal(res.data.currencyCode, 'USD');
    assert.equal(res.data.branchSummary[0]?.expenseMinor, '125000');
    assert.equal(res.data.monthlySeries[0]?.exitedMembers, 2);
  });
});
