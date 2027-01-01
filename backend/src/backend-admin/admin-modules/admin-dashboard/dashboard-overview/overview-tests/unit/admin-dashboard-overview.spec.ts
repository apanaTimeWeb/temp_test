// RESPONSIBILITY: Unit specification covering 8 states, tenant-tz windows, validation, mappers, RAG PII redaction, and error mapping for dashboard-overview.

import { Logger } from '@nestjs/common';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { REQUIRE_FEATURE_METADATA_KEY } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminDashboardOverviewQueryController } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-controllers/admin-dashboard-overview.controller.js';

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
  it('applies the operational dashboard entitlement to both query handlers', () => {
    const controller = AdminDashboardOverviewQueryController;
    for (const handler of [controller.prototype.getOverview, controller.prototype.getBranchSummary]) {
      const guards = [...Reflect.getMetadata(GUARDS_METADATA, controller), ...(Reflect.getMetadata(GUARDS_METADATA, handler) ?? [])];
      assert.ok(guards.includes(CoreFeatureEntitlementGuard));
      assert.equal(Reflect.getMetadata(REQUIRE_FEATURE_METADATA_KEY, handler) ?? Reflect.getMetadata(REQUIRE_FEATURE_METADATA_KEY, controller), 'admin:dashboard-overview');
    }
  });

  it('rejects incomplete custom windows before acquiring a database connection for either endpoint', async () => {
    const service = new AdminDashboardOverviewService(undefined, new AdminDashboardOverviewRepository());
    for (const [start, end] of [[undefined, undefined], ['2026-06-10', undefined], [undefined, '2026-06-10']]) {
      await assert.rejects(service.getOverview(LIB_ID, BRANCH_ID, 'custom', start, end), AdminDashboardOverviewValidationException);
      await assert.rejects(service.getBranchSummary(LIB_ID, 'custom', BRANCH_ID, start, end), AdminDashboardOverviewValidationException);
    }
  });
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
    assert.equal(rag[0].title, 'admin-dashboard-overview-0');
    assert.equal(rag[0].id, 'admin-dashboard-overview-0');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('managerName' in rag[0].metadata, false);
    const overviewRag = mapAdminDashboardOverviewListToRag([
      { libraryId: LIB_ID, branchId: BRANCH_ID, totalMembers: 4 },
    ]) as Array<{ id: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(overviewRag[0].id, 'admin-dashboard-overview-0');
    assert.equal(overviewRag[0].title, 'admin-dashboard-overview-0');
    assert.equal('libraryId' in overviewRag[0].metadata, false);
    assert.equal('branchId' in overviewRag[0].metadata, false);
  });

  it('scopes unread_notifications per actor via admin_notification_reads when actorId is valid and logs PII-free DB errors', async () => {
    const captured: Array<{ sql: string; params: unknown[] }> = [];
    const mockDs = {
      isInitialized: true,
      manager: {
        query: async (sql: string, params: unknown[] = []) => {
          captured.push({ sql, params });
          return [{ operating_branches: 1, unread_notifications: 1, currency: 'INR' }];
        },
      },
    } as unknown as DataSource;
    const service = new AdminDashboardOverviewService(mockDs, new AdminDashboardOverviewRepository());
    const actorId = '33333333-3333-4333-8333-333333333333';
    await service.getOverview(LIB_ID, BRANCH_ID, 'this_month', undefined, undefined, actorId);
    assert.match(captured[0]?.sql ?? '', /LEFT JOIN public\.admin_notification_reads nr ON nr\.notification_id = n\.id AND nr\.library_id = \$1::uuid AND nr\.user_id = \$5::uuid/);
    assert.match(captured[0]?.sql ?? '', /nr\.dismissed_at IS NULL AND COALESCE\(nr\.is_read, n\.is_read\) = false/);
    assert.deepEqual(captured[0]?.params, [LIB_ID, 'Asia/Kolkata', 'INR', BRANCH_ID, actorId]);

    await service.getOverview(LIB_ID, BRANCH_ID, 'this_month', undefined, undefined, 'not-a-uuid');
    assert.doesNotMatch(captured[1]?.sql ?? '', /admin_notification_reads/);

    const logged: string[] = [];
    const origError = Logger.prototype.error;
    Logger.prototype.error = function (msg: unknown) {
      logged.push(String(msg));
    };
    try {
      const failingService = new AdminDashboardOverviewService(
        {
          isInitialized: true,
          manager: {
            query: async () => {
              throw Object.assign(new Error('secret pii 9876543210'), { code: '57014' });
            },
          },
        } as unknown as DataSource,
        new AdminDashboardOverviewRepository(),
      );
      await assert.rejects(() => failingService.getOverview(LIB_ID), AdminDashboardOverviewTransactionFailedException);
    } finally {
      Logger.prototype.error = origError;
    }
    assert.equal(logged.some((m) => m.includes('DASHBOARD_OVERVIEW_DB_ERROR name=Error pgCode=57014')), true);
    assert.equal(logged.some((m) => m.includes('9876543210')), false);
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
          operating_branches: '1',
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
    assert.equal(res.data.operatingBranches, 1);
    assert.equal(res.data.monthlyRevenueMinor, '150000');
    assert.equal(res.data.pendingDuesMinor, '5000');
    assert.match(queries[0]?.sql ?? '', /SUM\(m\.due_fee_minor\) FROM public\.admin_members m WHERE m\.library_id = \$1::uuid AND m\.deleted_at IS NULL AND m\.due_fee_minor > 0 AND m\.currency = dashboard_currency\.code AND m\.branch_id = \$4::uuid/);
    assert.match(queries[0]?.sql ?? '', /FROM public\.manager_payment_promises p/);
    assert.match(queries[0]?.sql ?? '', /p\.status::text IN \('PENDING', 'OVERDUE'\)/);
    assert.match(queries[0]?.sql ?? '', /p\.currency = dashboard_currency\.code AND p\.branch_id = \$4::uuid/);
    assert.match(queries[0]?.sql ?? '', /GREATEST\(0, p_open\.promised_total - CASE WHEN m\.currency = dashboard_currency\.code THEN COALESCE\(m\.due_fee_minor, 0\) ELSE 0 END\)/);
    assert.match(queries[0]?.sql ?? '', /AS pending_dues_minor/);
    assert.equal(res.data.currency, 'INR');
    assert.deepEqual(queries[0]?.params, [LIB_ID, 'Asia/Kolkata', 'INR', BRANCH_ID, '2026-06-01', '2026-06-30']);
    assert.match(queries[0]?.sql ?? '', /WITH tenant_tz AS/);
    assert.match(queries[0]?.sql ?? '', /\$2::text/);
    assert.match(queries[0]?.sql ?? '', /\$3::text/);
    assert.doesNotMatch(queries[0]?.sql ?? '', /'Asia\/Kolkata'/);
    assert.doesNotMatch(queries[0]?.sql ?? '', /'INR'/);
    assert.match(queries[0]?.sql ?? '', /bounds\.today/);
    assert.match(queries[0]?.sql ?? '', /status::text = 'APPROVED'/);
    assert.match(queries[0]?.sql ?? '', /FROM public\.admin_staff_payrolls WHERE library_id = \$1::uuid AND deleted_at IS NULL AND currency = dashboard_currency\.code AND status::text = 'DISBURSED'/);
    assert.match(queries[0]?.sql ?? '', /SUM\(net_amount_minor\)/);
    assert.match(queries[0]?.sql ?? '', /status::text IN \('PAID', 'COMPLETED'\)/);
    assert.doesNotMatch(queries[0]?.sql ?? '', /'SUCCESS'|'VERIFIED'|'SETTLED'/);
    assert.match(queries[0]?.sql ?? '', /COALESCE\(n\.target_roles, '\["ADMIN","MANAGER"\]'::jsonb\) @> '\["ADMIN"\]'::jsonb/);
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
    assert.match(captured[0]?.sql ?? '', /FROM public\.admin_staff_payrolls sp WHERE sp\.library_id = \$1::uuid AND sp\.branch_id = b\.id AND sp\.deleted_at IS NULL AND sp\.status::text = 'DISBURSED'/);
    assert.match(captured[0]?.sql ?? '', /SUM\(sp\.net_amount_minor\)/);
    assert.match(captured[0]?.sql ?? '', /p\.status::text IN \('PAID', 'COMPLETED'\)/);
    assert.doesNotMatch(captured[0]?.sql ?? '', /'SUCCESS'|'VERIFIED'|'SETTLED'/);
    assert.doesNotMatch(captured[0]?.sql ?? '', /status::text <> 'REJECTED'/);
    assert.match(captured[0]?.sql ?? '', /FROM public\.admin_expenses WHERE library_id = \$1::uuid AND branch_id = b\.id AND deleted_at IS NULL/);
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
