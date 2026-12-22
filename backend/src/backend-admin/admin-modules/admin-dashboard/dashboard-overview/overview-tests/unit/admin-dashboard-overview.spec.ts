// RESPONSIBILITY: Unit specification covering 8 states, tenant-tz windows, validation, mappers, RAG PII redaction, and error mapping for dashboard-overview.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINDASHBOARDOVERVIEW_8_STATES } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-tests/fixtures/admin-dashboard-overview-8states.fixture.js';
import { createAdminDashboardOverviewHarness } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-tests/harness/admin-dashboard-overview.harness.js';
import { mapAdminDashboardOverviewListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview-rag.mapper.js';
import { isValidIsoCalendarDate } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview.mapper.js';
import { AdminDashboardOverviewRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview.repository.js';
import { AdminDashboardOverviewService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-services/admin-dashboard-overview.service.js';
import {
  AdminDashboardOverviewDatabaseUnavailableException,
  AdminDashboardOverviewTransactionFailedException,
  AdminDashboardOverviewValidationException,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-exceptions/admin-dashboard-overview.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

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

  it('strips PII including managerName and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminDashboardOverviewListToRag([
      { ...ADMINDASHBOARDOVERVIEW_8_STATES.populated.items[0], branchId: BRANCH_ID, branchName: 'Main Branch', managerName: 'Vikram Singh' },
    ]) as Array<{ id: string; source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-dashboard-overview');
    assert.equal(rag[0].title, 'Main Branch');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('managerName' in rag[0].metadata, false);
  });

  it('validates real ISO calendar dates accurately', () => {
    assert.equal(isValidIsoCalendarDate('2026-06-30'), true);
    assert.equal(isValidIsoCalendarDate('2024-02-29'), true);
    assert.equal(isValidIsoCalendarDate('2026-02-31'), false);
    assert.equal(isValidIsoCalendarDate('2026-06-01T12:00:00Z'), false);
  });

  it('fails closed on missing libraryId, uses tenant-tz CTE, and reuses custom date bind params', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        return [{
          total_members: '10',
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
    const service = new AdminDashboardOverviewService(mockDs, new AdminDashboardOverviewRepository());

    await assert.rejects(() => service.getOverview(undefined), AdminDashboardOverviewValidationException);

    const res = await service.getOverview(LIB_ID, BRANCH_ID, 'custom', '2026-06-01', '2026-06-30');
    assert.equal(res.data.totalMembers, 10);
    assert.equal(res.data.monthlyRevenueMinor, '150000');
    assert.equal(res.data.currency, 'INR');
    assert.deepEqual(queries[0]?.params, [LIB_ID, 'Asia/Kolkata', 'INR', BRANCH_ID, '2026-06-01', '2026-06-30']);
    assert.match(queries[0]?.sql ?? '', /WITH tenant_tz AS/);
    assert.match(queries[0]?.sql ?? '', /\$2::text/);
    assert.match(queries[0]?.sql ?? '', /\$3::text/);
    assert.doesNotMatch(queries[0]?.sql ?? '', /'Asia\/Kolkata'/);
    assert.doesNotMatch(queries[0]?.sql ?? '', /'INR'/);
    assert.match(queries[0]?.sql ?? '', /bounds\.today/);
    assert.match(queries[0]?.sql ?? '', /status::text = 'APPROVED'/);
    assert.doesNotMatch(queries[0]?.sql ?? '', /status::text <> 'REJECTED'/);
  });

  it('rejects invalid range, fake calendar dates, reversed range, and returns zeroed defaults on empty SQL row', async () => {
    const mockDs = { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource;
    const service = new AdminDashboardOverviewService(mockDs, new AdminDashboardOverviewRepository());

    await assert.rejects(() => service.getOverview(LIB_ID, BRANCH_ID, 'bogus_range'), AdminDashboardOverviewValidationException);
    await assert.rejects(() => service.getOverview(LIB_ID, BRANCH_ID, 'custom', '2026-02-31', '2026-03-01'), AdminDashboardOverviewValidationException);
    await assert.rejects(() => service.getOverview(LIB_ID, BRANCH_ID, 'custom', '2026-06-30', '2026-06-01'), AdminDashboardOverviewValidationException);

    const empty = await service.getOverview(LIB_ID);
    assert.equal(empty.data.totalMembers, 0);
    assert.equal(empty.data.monthlyRevenueMinor, '0');
    assert.equal(empty.data.currency, 'INR');
  });

  it('aggregates branch summary with deterministic ORDER BY, branch-scoped currency fallback, and safe error mapping', async () => {
    const captured: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        captured.push({ sql, params });
        return [{
          branch_id: BRANCH_ID,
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
        }];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const service = new AdminDashboardOverviewService(mockDs, new AdminDashboardOverviewRepository());

    const summary = await service.getBranchSummary(LIB_ID, 'today', BRANCH_ID);
    assert.equal(summary.data.currency, 'USD');
    assert.equal(summary.data.branchSummary[0]?.expensesMinor, '1200000');
    assert.equal(summary.data.branchSummary[0]?.renewalRate, 90);
    assert.match(captured[0]?.sql ?? '', /ORDER BY b\.name ASC, b\.id ASC/);
    assert.match(captured[0]?.sql ?? '', /e\.status::text = 'APPROVED'/);
    assert.doesNotMatch(captured[0]?.sql ?? '', /status::text <> 'REJECTED'/);
    assert.match(captured[0]?.sql ?? '', /FROM public\.admin_expenses WHERE library_id = \$1::uuid AND deleted_at IS NULL AND branch_id = \$4::uuid/);
    assert.doesNotMatch(captured[0]?.sql ?? '', /'Asia\/Kolkata'/);
    assert.doesNotMatch(captured[0]?.sql ?? '', /'INR'/);

    const dbDown = new AdminDashboardOverviewService(undefined, new AdminDashboardOverviewRepository());
    await assert.rejects(() => dbDown.getOverview(LIB_ID), AdminDashboardOverviewDatabaseUnavailableException);

    const pg22P02 = new AdminDashboardOverviewService(
      { isInitialized: true, manager: { query: async () => { throw Object.assign(new Error('bad uuid'), { code: '22P02' }); } } } as unknown as DataSource,
      new AdminDashboardOverviewRepository(),
    );
    await assert.rejects(() => pg22P02.getOverview(LIB_ID), AdminDashboardOverviewValidationException);

    const fail = new AdminDashboardOverviewService(
      { isInitialized: true, manager: { query: async () => { throw new Error('db reset'); } } } as unknown as DataSource,
      new AdminDashboardOverviewRepository(),
    );
    await assert.rejects(() => fail.getBranchSummary(LIB_ID), AdminDashboardOverviewTransactionFailedException);
  });
});
