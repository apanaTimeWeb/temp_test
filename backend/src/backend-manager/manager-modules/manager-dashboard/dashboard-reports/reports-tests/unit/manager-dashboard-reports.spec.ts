// RESPONSIBILITY: Behavioral unit tests covering 8 states, BigInt minor-to-major math, calendar-date bounds, recursive absentee PII scrubbing, live PG enums, branch isolation, and DB error propagation.

import 'reflect-metadata';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ManagerDashboardReportsQueryController } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-controllers/manager-dashboard-reports.controller.js';
import {
  ManagerDashboardReportsDatabaseUnavailableException,
  ManagerDashboardReportsForbiddenException,
  ManagerDashboardReportsTransactionFailedException,
  ManagerDashboardReportsValidationException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-exceptions/manager-dashboard-reports.exceptions.js';
import {
  minorToMajorRounded,
  parseSignedMinorInt,
  resolveReportDateBounds,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-mappers/manager-dashboard-reports.mapper.js';
import { mapManagerDashboardReportsListToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-mappers/manager-dashboard-reports-rag.mapper.js';
import { ManagerDashboardReportsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports.repository.js';
import { ManagerDashboardReportsService } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-services/manager-dashboard-reports.service.js';
import { MANAGERDASHBOARDREPORTS_8_STATES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-tests/fixtures/manager-dashboard-reports-8states.fixture.js';
import { createManagerDashboardReportsHarness } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-tests/harness/manager-dashboard-reports.harness.js';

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
  const service = new ManagerDashboardReportsService(ds, new ManagerDashboardReportsRepository());
  return { service, queries };
}

describe('ManagerDashboardReports unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(MANAGERDASHBOARDREPORTS_8_STATES).length, 8);
    assert.equal(MANAGERDASHBOARDREPORTS_8_STATES.empty.total, 0);
    const meta = createManagerDashboardReportsHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('validates calendar dates, Monday-aligned This Week, partial/future custom bounds, and signed BigInt math', () => {
    assert.deepEqual(resolveReportDateBounds('2026-12-21', 'This Week'), {
      startDate: '2026-12-21',
      endDate: '2026-12-21',
      businessDate: '2026-12-21',
    });
    assert.deepEqual(resolveReportDateBounds('2026-12-20', 'This Week'), {
      startDate: '2026-12-14',
      endDate: '2026-12-20',
      businessDate: '2026-12-20',
    });
    assert.deepEqual(resolveReportDateBounds('2026-12-21', 'Last 30 Days'), {
      startDate: '2026-11-22',
      endDate: '2026-12-21',
      businessDate: '2026-12-21',
    });
    assert.throws(
      () => resolveReportDateBounds('2026-12-21', 'This Month', { startDate: '2026-02-31', endDate: '2026-03-01' }),
      ManagerDashboardReportsValidationException,
    );
    assert.throws(
      () => resolveReportDateBounds('2026-12-21', 'This Month', { startDate: '2026-12-22', endDate: '2026-12-20' }),
      ManagerDashboardReportsValidationException,
    );
    assert.throws(
      () => resolveReportDateBounds('2026-12-21', 'This Month', { startDate: '2026-12-01' }),
      ManagerDashboardReportsValidationException,
    );
    assert.throws(
      () => resolveReportDateBounds('2026-12-21', 'This Month', { startDate: '2026-12-01', endDate: '2099-12-31' }),
      ManagerDashboardReportsValidationException,
    );
    assert.equal(minorToMajorRounded('125050'), 1251);
    assert.equal(minorToMajorRounded('125049'), 1250);
    assert.equal(minorToMajorRounded('-10050'), -101);
    assert.equal(parseSignedMinorInt('-10050'), -10050);
  });

  it('uses live PG enums, branch-scoped asset join, BigInt math, and strips nested absentee PII in ?format=rag envelope', async () => {
    const rag = mapManagerDashboardReportsListToRag(
      MANAGERDASHBOARDREPORTS_8_STATES.populated.items,
    ) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-dashboard-reports');
    assert.equal('email' in rag[0].metadata, false);

    const { service, queries } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('AS total_students')) return [{ total_students: 10, avg_attendance_pct: 80, new_admissions: 2, open_enquiries: 3 }];
      if (sql.includes('AS monthly_price_minor')) return [{ shift_name: 'Morning', start_time: '06:00', end_time: '12:00', capacity: 20, monthly_price_minor: '120050', students_count: 10, total_members_count: 11, paid_students: 9, actual_collected_minor: '1201000' }];
      if (sql.includes('AS period_label')) return [{ period_label: '21 Dec', joined: 2, exited: 0 }];
      if (sql.includes('AS day_label')) return [{ day_label: 'Mon', avg_pct: 80 }];
      if (sql.includes('AS last_present')) return [{ name: 'Aarav', member_code: null, shift_name: 'Morning', consecutive_absent_days: 4, last_present: '2026-12-16' }];
      if (sql.includes('FROM public.admin_complaints')) return [{ status: 'RESOLVED', total: 2 }];
      if (sql.includes('AS month_label')) return [{ month_label: 'Dec 2026', new_enq: 10, converted: 4 }];
      if (sql.includes('FROM public.admin_lockers')) return [{ total: 10, occupied: 7 }];
      if (sql.includes('FROM public.manager_asset_maintenance_logs')) return [{ item_name: 'Chair', location_name: 'Hall A', reported_date: '2026-12-20', status: 'PENDING' }];
      return [];
    });

    const ctrl = new ManagerDashboardReportsQueryController(service);
    const req = { tenantContext: { libraryId: LIB_ID, actorId: ACTOR_ID, branchId: BRANCH_A, roles: ['MANAGER'] }, requestId: ACTOR_ID };

    const jsonRes = (await ctrl.getReports(LIB_ID, { branchId: BRANCH_A, range: 'This Month' }, req)) as {
      success: boolean;
      data: {
        absenteeRows: Array<{ smartId: string }>;
        shiftProfitabilityRows: Array<{ monthlyRate: number; grossRevenue: number; grossRevenueMinor?: number; currency?: string; marginRating: string; collectionRate: string }>;
        maintenanceRows: Array<{ status?: string; priority?: string | null }>;
      };
    };
    assert.equal(jsonRes.success, true);
    assert.equal(jsonRes.data.absenteeRows[0].smartId, 'PENDING');
    assert.equal(jsonRes.data.shiftProfitabilityRows[0].monthlyRate, 1201);
    assert.equal(jsonRes.data.shiftProfitabilityRows[0].grossRevenue, 12010);
    assert.equal(jsonRes.data.shiftProfitabilityRows[0].grossRevenueMinor, 1201000);
    assert.equal(jsonRes.data.shiftProfitabilityRows[0].collectionRate, '100%');
    assert.equal(jsonRes.data.shiftProfitabilityRows[0].marginRating, 'High');
    assert.equal(jsonRes.data.maintenanceRows[0].priority, null);
    assert.equal(jsonRes.data.maintenanceRows[0].status, 'PENDING');

    const ragRes = (await ctrl.getReports(LIB_ID, { branchId: BRANCH_A, format: 'rag' }, req)) as {
      success: boolean;
      format: string;
      data: {
        summary: string;
        metadata: {
          absenteeRows: Array<Record<string, unknown>>;
          absenteesChartData: Array<Record<string, unknown>>;
          complaintsData: Array<Record<string, unknown>>;
        };
      };
    };
    assert.equal(ragRes.success, true);
    assert.equal(ragRes.format, 'rag');
    assert.equal('name' in ragRes.data.metadata.absenteeRows[0], false);
    assert.equal('smartId' in ragRes.data.metadata.absenteeRows[0], false);
    assert.equal('id' in ragRes.data.metadata.absenteeRows[0], false);
    assert.equal('name' in ragRes.data.metadata.absenteesChartData[0], false);
    assert.equal(ragRes.data.metadata.complaintsData[0].name, 'Resolved');
    assert.ok(ragRes.data.summary.includes('Active Members: 10'));

    const allSql = queries.map((q) => q.sql).join('\n');
    assert.equal(allSql.includes('CHECKED_IN'), false);
    assert.equal(allSql.includes('ALLOTTED'), false);
    assert.equal(allSql.includes("'SUCCESS'"), false);
    assert.equal(allSql.includes("'VERIFIED'"), false);
    assert.equal(allSql.includes("'SETTLED'"), false);
    assert.equal(allSql.includes('LIMIT 7'), false);
    assert.ok(allSql.includes('sh.active = true'));
    assert.ok(allSql.includes('p.branch_id = sh.branch_id'));
    assert.ok(allSql.includes('public.admin_refunds'));
    assert.ok(allSql.includes('public.admin_seats'));
    assert.ok(allSql.includes('UPPER(COALESCE(NULLIF(BTRIM(status::text)'));
    assert.ok(allSql.includes('AT TIME ZONE'));
    assert.ok(allSql.includes('a.branch_id = l.branch_id'));
    assert.ok(allSql.includes('p.payment_date BETWEEN $2::date AND $3::date'));
    assert.ok(allSql.includes('active_collected_minor'));
    assert.ok(allSql.includes("status::text = 'OCCUPIED'"));
  });

  it('prorates expected revenue by selected range days and separates active vs inactive collections', async () => {
    const { service } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-20' }];
      if (sql.includes('AS total_students')) return [{ total_students: 10, avg_attendance_pct: 80, new_admissions: 1, open_enquiries: 2 }];
      if (sql.includes('AS monthly_price_minor')) {
        return [{
          shift_name: 'Evening', start_time: '16:00', end_time: '21:00', capacity: 20,
          monthly_price_minor: '300000', students_count: 10, total_members_count: 12, paid_students: 5,
          actual_collected_minor: '1050000', active_collected_minor: '350000',
        }];
      }
      return [];
    });
    // This Week for 2026-12-20 (Sunday) = Mon Dec 14..Sun Dec 20 (7 inclusive days).
    // Expected = 10 * 300000 * 7 / 30 = 700000. Active collected = 350000 => 50% (Moderate), total revenue still 1050000.
    const res = await service.getReports(LIB_ID, BRANCH_A, 'This Week', undefined, { actorBranchId: BRANCH_A });
    const row = res.data.shiftProfitabilityRows[0];
    assert.equal(row.grossRevenueMinor, 1050000);
    assert.equal(row.activeCollectedMinor, 350000);
    assert.equal(row.inactiveCollectedMinor, 700000);
    assert.equal(row.collectionRate, '50%');
    assert.equal(row.marginRating, 'Moderate');
  });

  it('returns null collectionRate and marginRating when students_count is 0 and collected > 0', async () => {
    const { service } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('AS total_students')) return [{ total_students: 0, avg_attendance_pct: 0, new_admissions: 0, open_enquiries: 0 }];
      if (sql.includes('AS monthly_price_minor')) return [{ shift_name: 'Morning', start_time: '06:00', end_time: '12:00', capacity: 20, monthly_price_minor: '120000', students_count: 0, paid_students: 1, actual_collected_minor: '50000' }];
      return [];
    });
    const res = await service.getReports(LIB_ID, BRANCH_A, 'This Month', undefined, { actorBranchId: BRANCH_A });
    assert.equal(res.data.shiftProfitabilityRows[0].collectionRate, null);
    assert.equal(res.data.shiftProfitabilityRows[0].marginRating, null);
  });

  it('returns null collectionRate and marginRating when students_count is 0 and active_collected_minor is 0 even with inactive revenue (S2-B1)', async () => {
    const { service } = makeService(async (sql) => {
      if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
      if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
      if (sql.includes('AS total_students')) return [{ total_students: 0, avg_attendance_pct: 0, new_admissions: 0, open_enquiries: 0 }];
      if (sql.includes('AS monthly_price_minor')) {
        return [{
          shift_name: 'Night', start_time: '22:00', end_time: '06:00', capacity: 20,
          monthly_price_minor: '120000', students_count: 0, total_members_count: 2,
          paid_students: 0, actual_collected_minor: '50000', active_collected_minor: '0',
        }];
      }
      return [];
    });
    const res = await service.getReports(LIB_ID, BRANCH_A, 'This Month', undefined, { actorBranchId: BRANCH_A });
    const row = res.data.shiftProfitabilityRows[0];
    assert.equal(row.collectionRate, null);
    assert.equal(row.marginRating, null);
    assert.equal(row.totalMembersCount, 2);
    assert.equal(row.activeCollectedMinor, 0);
    assert.equal(row.inactiveCollectedMinor, 50000);
  });

  it('enforces cross-branch 403 and propagates DB errors without fake fallbacks', async () => {
    const { service } = makeService(async () => []);
    await assert.rejects(
      () => service.getReports(LIB_ID, BRANCH_B, 'This Month', undefined, { actorBranchId: BRANCH_A }),
      ManagerDashboardReportsForbiddenException,
    );
    await assert.rejects(
      () => service.getReports(LIB_ID, BRANCH_A, 'This Month'),
      ManagerDashboardReportsForbiddenException,
    );
    await assert.rejects(() => service.getReports('bad-uuid'), ManagerDashboardReportsValidationException);

    const unavailable = new ManagerDashboardReportsService(undefined, new ManagerDashboardReportsRepository());
    await assert.rejects(() => unavailable.getReports(LIB_ID), ManagerDashboardReportsDatabaseUnavailableException);

    const failing = makeService(async () => {
      throw new Error('pg error');
    });
    await assert.rejects(() => failing.service.getReports(LIB_ID), ManagerDashboardReportsTransactionFailedException);

    let capturedActorId: string | undefined;
    const ctrl = new ManagerDashboardReportsQueryController({
      getReports: async (
        _lib?: string,
        _br?: string,
        _range?: string,
        _win?: unknown,
        actor?: { actorId?: string },
      ) => {
        capturedActorId = actor?.actorId;
        return { success: true, message: 'ok', data: {}, requestId: ACTOR_ID, statusCode: 200 };
      },
    } as unknown as ManagerDashboardReportsService);
    await ctrl.getReports(LIB_ID, {}, { user: { sub: ACTOR_ID, roles: ['ADMIN'] }, requestId: ACTOR_ID });
    assert.equal(capturedActorId, ACTOR_ID);
  });
});
