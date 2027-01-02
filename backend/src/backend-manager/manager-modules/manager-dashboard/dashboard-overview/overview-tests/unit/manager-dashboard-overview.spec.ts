// RESPONSIBILITY: Behavioral unit tests covering 8 states, BigInt minor-unit math, timezone date-range validation, recursive RAG PII scrubbing, branch isolation, live PG enum usage, and DB error propagation.

import 'reflect-metadata';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ManagerDashboardOverviewQueryController } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-controllers/manager-dashboard-overview.controller.js';
import {
  ManagerDashboardOverviewDatabaseUnavailableException,
  ManagerDashboardOverviewForbiddenException,
  ManagerDashboardOverviewTransactionFailedException,
  ManagerDashboardOverviewValidationException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-exceptions/manager-dashboard-overview.exceptions.js';
import {
  mapOverviewSeatStatus,
  mapOverviewShiftLabel,
  parseSafeMinorInt,
  resolveOverviewDateRange,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper.js';
import { selectActiveShift } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-shift.helper.js';
import { mapManagerDashboardOverviewListToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-rag.mapper.js';
import { ManagerDashboardOverviewCountsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-counts.repository.js';
import { ManagerDashboardOverviewRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview.repository.js';
import { ManagerDashboardOverviewService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-services/manager-dashboard-overview.service.js';
import { MANAGERDASHBOARDOVERVIEW_8_STATES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/fixtures/manager-dashboard-overview-8states.fixture.js';
import { createManagerDashboardOverviewHarness } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/harness/manager-dashboard-overview.harness.js';

import type { DataSource } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_A = '22222222-2222-4222-8222-222222222222';
const BRANCH_B = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';

interface RecordedQuery {
  sql: string;
  params: unknown[];
}

function makeService(queryFn: (sql: string, params: unknown[]) => Promise<unknown>) {
  const queries: RecordedQuery[] = [];
  const manager = {
    query: async (sql: string, params: unknown[] = []) => {
      queries.push({ sql, params });
      return queryFn(sql, params);
    },
  };
  const ds = { isInitialized: true, manager } as unknown as DataSource;
  const countsRepo = new ManagerDashboardOverviewCountsRepository();
  const repo = new ManagerDashboardOverviewRepository(countsRepo);
  const service = new ManagerDashboardOverviewService(ds, repo, countsRepo);
  return { service, queries };
}

describe('ManagerDashboardOverview unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(MANAGERDASHBOARDOVERVIEW_8_STATES).length, 8);
    assert.equal(MANAGERDASHBOARDOVERVIEW_8_STATES.empty.total, 0);
    const meta = createManagerDashboardOverviewHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('validates calendar dates, tenant week/month ranges, and BigInt minor-unit precision', () => {
    assert.deepEqual(resolveOverviewDateRange('2026-12-21', { timeRange: 'this_month' }), {
      startDate: '2026-12-01',
      endDate: '2026-12-21',
      businessDate: '2026-12-21',
    });
    assert.deepEqual(resolveOverviewDateRange('2026-12-20', { timeRange: 'this_week' }), {
      startDate: '2026-12-14',
      endDate: '2026-12-20',
      businessDate: '2026-12-20',
    });
    assert.throws(
      () => resolveOverviewDateRange('2026-12-21', { timeRange: 'custom', startDate: '2026-02-31', endDate: '2026-03-01' }),
      ManagerDashboardOverviewValidationException,
    );
    assert.throws(
      () => resolveOverviewDateRange('2026-12-21', { timeRange: 'custom', startDate: '2026-12-22', endDate: '2026-12-20' }),
      ManagerDashboardOverviewValidationException,
    );
    assert.throws(
      () => resolveOverviewDateRange('2026-12-21', { timeRange: 'custom', startDate: '2026-12-01' }),
      ManagerDashboardOverviewValidationException,
    );
    assert.throws(
      () => resolveOverviewDateRange('2026-12-21', { timeRange: 'custom', startDate: '2026-12-01', endDate: '2099-12-31' }),
      ManagerDashboardOverviewValidationException,
    );
    assert.equal(parseSafeMinorInt('125000', 'cashInDrawerMinor'), 125000);
    assert.equal(parseSafeMinorInt('-5000', 'cashInDrawerMinor'), -5000);
    assert.throws(() => parseSafeMinorInt('99999999999999999999', 'cashInDrawerMinor'), ManagerDashboardOverviewValidationException);
    assert.equal(mapOverviewSeatStatus('MAINTENANCE', true), 'maintenance');
    assert.equal(mapOverviewSeatStatus('BROKEN', false), 'broken');
    assert.equal(mapOverviewSeatStatus('EXPIRING', false), 'expiring');
    assert.equal(mapOverviewSeatStatus('OCCUPIED', true), 'expiring');
    assert.equal(mapOverviewSeatStatus('FREE', true), 'available');
    assert.equal(mapOverviewShiftLabel(null), '');
    assert.equal(mapOverviewShiftLabel('Morning'), 'Morning');
    const active = selectActiveShift(
      [
        { name: 'Morning', start_time: '06:00', end_time: '12:00' },
        { name: 'Evening', start_time: '17:00', end_time: '21:00' },
      ],
      '18:30',
    );
    assert.equal(active?.shift.name, 'Evening');
    assert.equal(active?.timeRemaining, 'Ends in 2h 30m');
    assert.equal(selectActiveShift([{ name: 'Morning', start_time: '06:00', end_time: '12:00' }], '18:30'), null);
  });

  it('recursively scrubs nested PII in ?format=rag envelope and uses live PG enums without float casts or CURRENT_DATE', async () => {
    const rag = mapManagerDashboardOverviewListToRag(
      MANAGERDASHBOARDOVERVIEW_8_STATES.populated.items,
    ) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-dashboard-overview');
    assert.equal('email' in rag[0].metadata, false);

    const { service, queries } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches WHERE')) return [{ ok: 1 }];
      if (sql.includes('FROM public.libraries')) return [{ timezone: 'Asia/Kolkata', businessDate: '2026-12-21', timeHHMM: '09:00' }];
      if (sql.includes('FULL OUTER JOIN ref')) {
        return [{ currency: 'USD', cash_minor_text: '30000', digital_minor_text: '75000' }];
      }
      if (sql.includes('AS total_members')) {
        return [{
          total_members: 10, all_members_count: 11, today_attendance: 6, new_enquiries_today: 2, new_enquiries_unactioned_count: 1, total_seats: 20,
          occupied_seats: 12, fees_due_count: 3, payment_promises_count: 2, renewals_due_count: 1, open_enquiries_count: 4,
          dropout_risk_count: 1, facility_tickets_count: 2, overstay_count: 0,
          cash_minor_text: '0', digital_minor_text: '0', settlement_verified: true,
        }];
      }
      if (sql.includes('AS is_expiring')) return [{ seat_code: 'A-1', status: 'OCCUPIED', is_expiring: false }];
      if (sql.includes('AS shift_name')) return [{ name: 'Aarav', member_code: null, shift_name: 'Morning Batch' }];
      if (sql.includes('FROM public.admin_enquiries')) return [{ id: ACTOR_ID, name: 'Riya', phone: '9876543210', status: 'FOLLOW_UP' }];
      if (sql.includes('FROM public.admin_shifts')) return [{ name: 'Morning', start_time: '06:00', end_time: '12:00' }];
      if (sql.includes('AS smart_id')) return [{ id: ACTOR_ID, name: 'Kabir', smart_id: 'LIB-1', seat: 'A-1', shift: 'Morning', branch: 'Main', phone: '9811111111', age: 21 }];
      return [];
    });

    const ctrl = new ManagerDashboardOverviewQueryController(service);
    const req = { tenantContext: { libraryId: LIB_ID, actorId: ACTOR_ID, branchId: BRANCH_A, roles: ['MANAGER'] }, requestId: ACTOR_ID };

    const jsonRes = (await ctrl.getOverview(LIB_ID, { branchId: BRANCH_A }, req)) as {
      success: boolean;
      data: {
        kpiData: Array<{ title: string; value: number | string; trend: string }>;
        actionItems: Array<{ title: string; count: string }>;
        operationalAlerts?: { hotLeadsCount: number };
        cashDrawer: { totalCollectionsMinor: number; currency: string; settlementStatus: string };
        recentAdmissions: Array<{ smartId: string }>;
        liveShift?: { currentShiftName: string; timeRemaining: string };
      };
    };
    assert.equal(jsonRes.success, true);
    assert.equal(jsonRes.data.kpiData.find((k) => k.title === 'New Inquiries')?.value, 2);
    assert.equal(jsonRes.data.kpiData.find((k) => k.title === 'New Inquiries')?.trend, '4 open');
    assert.equal(jsonRes.data.actionItems.find((a) => a.title === 'New enquiries')?.count, '1');
    assert.equal(jsonRes.data.operationalAlerts?.hotLeadsCount, 4);
    assert.equal(jsonRes.data.cashDrawer.totalCollectionsMinor, 105000);
    assert.equal(jsonRes.data.cashDrawer.currency, 'USD');
    assert.equal(jsonRes.data.cashDrawer.settlementStatus, 'verified');
    assert.equal(jsonRes.data.recentAdmissions[0].smartId, 'PENDING');
    assert.equal(jsonRes.data.liveShift?.currentShiftName, 'Morning');
    assert.equal(jsonRes.data.liveShift?.timeRemaining, 'Ends in 3h');

    const ragRes = (await ctrl.getOverview(LIB_ID, { branchId: BRANCH_A, format: 'rag' }, req)) as {
      success: boolean;
      format: string;
      data: { summary: string; metadata: { recentEnquiries: Array<Record<string, unknown>>; birthdays: Array<Record<string, unknown>>; recentAdmissions: Array<Record<string, unknown>> } };
    };
    assert.equal(ragRes.success, true);
    assert.equal(ragRes.format, 'rag');
    assert.equal('phone' in ragRes.data.metadata.recentEnquiries[0], false);
    assert.equal('name' in ragRes.data.metadata.recentEnquiries[0], false);
    assert.equal('id' in ragRes.data.metadata.recentEnquiries[0], false);
    assert.equal('id' in ragRes.data.metadata.birthdays[0], false);
    assert.equal('phone' in ragRes.data.metadata.birthdays[0], false);
    assert.equal('smartId' in ragRes.data.metadata.recentAdmissions[0], false);
    assert.ok(ragRes.data.summary.includes('Total Members: 10'));

    queries.length = 0;
    await ctrl.getKpis(LIB_ID, { branchId: BRANCH_A }, req);
    assert.equal(queries.some((q) => q.sql.includes('AS is_expiring')), false);
    assert.equal(queries.some((q) => q.sql.includes('AS shift_name')), false);
    assert.equal(queries.some((q) => q.sql.includes('AS smart_id')), false);

    queries.length = 0;
    await ctrl.getRecentActivity(LIB_ID, { branchId: BRANCH_A }, req);
    assert.equal(queries.some((q) => q.sql.includes('AS total_members')), false);
    assert.equal(queries.some((q) => q.sql.includes('AS is_expiring')), false);
    assert.equal(queries.some((q) => q.sql.includes('AS shift_name')), true);

    queries.length = 0;
    await ctrl.getOccupancySummary(LIB_ID, { branchId: BRANCH_A }, req);
    assert.equal(queries.some((q) => q.sql.includes('AS total_members')), false);
    assert.equal(queries.some((q) => q.sql.includes('AS shift_name')), false);
    assert.equal(queries.some((q) => q.sql.includes('AS is_expiring')), true);

    queries.length = 0;
    await ctrl.getOverview(LIB_ID, { branchId: BRANCH_A }, req);
    const countsSql = queries.find((q) => q.sql.includes('AS total_members'))!.sql;
    assert.equal(countsSql.includes('double precision'), false);
    assert.equal(countsSql.includes('CURRENT_DATE'), false);
    assert.equal(countsSql.includes('CHECKED_IN'), false);
    assert.equal(countsSql.includes('ALLOCATED'), false);
    assert.equal(countsSql.includes("'ESCALATED'"), false);
    assert.ok(countsSql.includes("'PRESENT', 'LATE'"));
    assert.ok(countsSql.includes("'OCCUPIED', 'EXPIRING'"));
    assert.ok(countsSql.includes('is_escalated_to_hq = true'));
    assert.ok(countsSql.includes('due_fee_minor'));
    assert.ok(countsSql.includes('out_time IS NULL'));
    assert.ok(countsSql.includes('AT TIME ZONE'));
    assert.ok(countsSql.includes('::bigint::text'));
    assert.ok(countsSql.includes('all_members_count'));
    assert.ok(countsSql.includes('new_enquiries_unactioned_count'));
    assert.ok(countsSql.includes('public.manager_payment_promises'));
    assert.ok(countsSql.includes("ds2.status <> 'APPROVED'::public.admin_daily_settlements_status_enum"));
    assert.ok(countsSql.includes('ds.branch_id = $2::uuid'));
    const drawerSql = queries.find((q) => q.sql.includes('FULL OUTER JOIN ref'))!.sql;
    assert.ok(drawerSql.includes('public.admin_refunds'));
    assert.ok(drawerSql.includes('public.admin_expenses'));
    assert.ok(drawerSql.includes('GROUP BY UPPER'));

    queries.length = 0;
    await ctrl.getOverview(LIB_ID, {}, { tenantContext: { libraryId: LIB_ID, roles: ['ADMIN'] }, user: { sub: ACTOR_ID }, requestId: ACTOR_ID });
    const orgCountsSql = queries.find((q) => q.sql.includes('AS total_members'))!.sql;
    assert.ok(orgCountsSql.includes('COUNT(DISTINCT (ds.branch_id, ds.settlement_date))'));
    assert.ok(orgCountsSql.includes("LOWER(br.status) = 'active'"));
  });

  it('enforces cross-branch 403 and propagates DB errors without fake fallbacks', async () => {
    const { service } = makeService(async () => []);
    await assert.rejects(
      () => service.getOverview(LIB_ID, BRANCH_B, {}, { actorBranchId: BRANCH_A }),
      ManagerDashboardOverviewForbiddenException,
    );
    await assert.rejects(
      () => service.getOverview(LIB_ID, BRANCH_A),
      ManagerDashboardOverviewForbiddenException,
    );
    await assert.rejects(() => service.getOverview('bad-uuid'), ManagerDashboardOverviewValidationException);

    const unavailable = new ManagerDashboardOverviewService(
      undefined,
      new ManagerDashboardOverviewRepository(new ManagerDashboardOverviewCountsRepository()),
      new ManagerDashboardOverviewCountsRepository(),
    );
    await assert.rejects(() => unavailable.getOverview(LIB_ID), ManagerDashboardOverviewDatabaseUnavailableException);

    const failing = makeService(async () => {
      throw new Error('pg down');
    });
    await assert.rejects(() => failing.service.getOverview(LIB_ID), ManagerDashboardOverviewTransactionFailedException);
  });
});
