// RESPONSIBILITY: Unit specification covering 8 states, tenant-tz CTE, BigInt precision, occupancy guards, RAG redaction, and errors for dashboard-reports.

import { Logger } from '@nestjs/common';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINDASHBOARDREPORTS_8_STATES } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-tests/fixtures/admin-dashboard-reports-8states.fixture.js';
import { createAdminDashboardReportsHarness } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-tests/harness/admin-dashboard-reports.harness.js';
import { mapAdminDashboardReportsListToRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-mappers/admin-dashboard-reports-rag.mapper.js';
import { AdminDashboardReportsRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-repositories/admin-dashboard-reports.repository.js';
import { AdminDashboardReportsService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-services/admin-dashboard-reports.service.js';
import {
  AdminDashboardReportsDatabaseUnavailableException,
  AdminDashboardReportsTransactionFailedException,
  AdminDashboardReportsValidationException,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-exceptions/admin-dashboard-reports.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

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

  it('strips PII and returns RAG projection with range title fallback', () => {
    const rag = mapAdminDashboardReportsListToRag([
      { ...ADMINDASHBOARDREPORTS_8_STATES.populated.items[0], libraryId: LIB_ID, range: 'thisYear', managerName: 'Secret Manager' },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-dashboard-reports');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('managerName' in rag[0].metadata, false);

    const ragDomain = mapAdminDashboardReportsListToRag([{
      libraryId: LIB_ID,
      range: 'last3Months',
      totalRevenueMinor: '100',
      branchSummary: [{ branchId: BRANCH_ID, branchName: 'Karol Bagh', managerName: 'Hidden', revenueMinor: '100' }],
    }]) as Array<{ id: string; title: string; metadata: Record<string, unknown> }>;
    assert.notEqual(ragDomain[0].id, LIB_ID);
    assert.equal('libraryId' in ragDomain[0].metadata, false);
    const branchMeta = (ragDomain[0].metadata.branchSummary as Array<Record<string, unknown>>)[0];
    assert.equal('branchId' in branchMeta, false);
    assert.equal('managerName' in branchMeta, false);
    assert.equal(branchMeta.branchName, 'Karol Bagh');
    assert.equal(ragDomain[0].title, 'Dashboard Reports (last3Months)');
  });

  it('fails closed on invalid libraryId/range, uses tenant-tz CTE, and computes BigInt netProfitMinor accurately', async () => {
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('total_revenue_minor')) {
          return [{ total_revenue_minor: '9007199254740993', total_expense_minor: '1000000000000000', currency_code: 'USD' }];
        }
        if (sql.includes('FROM public.admin_shifts sh')) {
          return [
            { shift_name: 'Morning', capacity: 50, active_members: 40 },
            { shift_name: 'ZeroCap', capacity: 0, active_members: 3 },
          ];
        }
        if (sql.includes('FROM public.branches b')) {
          return [{ branch_id: BRANCH_ID, branch_name: 'Karol Bagh', active_members: 40, occupied_seats: 30, total_seats: 50, revenue_minor: '500000', expense_minor: '125000' }];
        }
        if (sql.includes('exited_members')) {
          return [{ month_key: '2026-06', revenue_minor: '500000', expense_minor: '125000', new_members: 8, exited_members: 2 }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const service = new AdminDashboardReportsService(mockDs, new AdminDashboardReportsRepository());

    await assert.rejects(() => service.getReports(undefined), AdminDashboardReportsValidationException);
    await assert.rejects(() => service.getReports(LIB_ID, undefined, 'invalidRange'), AdminDashboardReportsValidationException);

    const res = await service.getReports(LIB_ID, BRANCH_ID, 'last3Months');
    assert.equal(res.data.totalRevenueMinor, '9007199254740993');
    assert.equal(res.data.totalExpenseMinor, '1000000000000000');
    assert.equal(res.data.netProfitMinor, '8007199254740993');
    assert.equal(res.data.currencyCode, 'USD');
    assert.equal(res.data.shiftOccupancy[0]?.occupancyPct, 80);
    assert.equal(res.data.shiftOccupancy[1]?.occupancyPct, 0);
    assert.equal(res.data.branchSummary[0]?.expenseMinor, '125000');
    assert.equal(res.data.monthlySeries[0]?.exitedMembers, 2);

    assert.equal(executed.length, 4);
    assert.match(executed[0]?.sql ?? '', /WITH tenant_tz AS/);
    assert.match(executed[0]?.sql ?? '', /status::text = 'APPROVED'/);
    assert.match(executed[0]?.sql ?? '', /admin_security_deposits/);
    assert.match(executed[0]?.sql ?? '', /admin_staff_payrolls/);
    assert.match(executed[0]?.sql ?? '', /admin_refunds/);
    assert.match(executed[0]?.sql ?? '', /GROUP BY currency ORDER BY COUNT\(\*\) DESC, SUM\(amount_minor\) DESC, currency ASC LIMIT 1/);
    assert.match(executed[1]?.sql ?? '', /ORDER BY sh\.name ASC, sh\.id ASC/);
    assert.match(executed[2]?.sql ?? '', /ORDER BY b\.name ASC, b\.id ASC/);
    assert.match(executed[2]?.sql ?? '', /e\.status::text = 'APPROVED'/);
    assert.match(executed[2]?.sql ?? '', /admin_security_deposits/);
    assert.match(executed[2]?.sql ?? '', /admin_staff_payrolls/);
    assert.match(executed[3]?.sql ?? '', /AT TIME ZONE bounds\.tz/);
    assert.match(executed[3]?.sql ?? '', /COALESCE\(m\.status_changed_at, m\.updated_at\) AT TIME ZONE bounds\.tz/);
    assert.match(executed[3]?.sql ?? '', /status::text = 'APPROVED'/);
    assert.match(executed[3]?.sql ?? '', /admin_security_deposits/);
    assert.match(executed[3]?.sql ?? '', /admin_staff_payrolls/);
    assert.ok(executed.every((q) => !q.sql.includes("status::text <> 'REJECTED'")));
    assert.ok(executed.every((q) => !q.sql.includes("'Asia/Kolkata'") && !q.sql.includes("'INR'")));
    assert.deepEqual(executed[0]?.params, [LIB_ID, 'Asia/Kolkata', BRANCH_ID, 'INR']);
    assert.deepEqual(executed[1]?.params, [LIB_ID, BRANCH_ID]);
    assert.deepEqual(executed[2]?.params, [LIB_ID, 'Asia/Kolkata', BRANCH_ID, 'INR']);
    assert.deepEqual(executed[3]?.params, [LIB_ID, 'Asia/Kolkata', BRANCH_ID, 'INR']);
  });

  it('returns zeroed defaults on empty rows and maps DB unavailable/22P02/500 safely', async () => {
    const emptyDs = { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource;
    const emptyService = new AdminDashboardReportsService(emptyDs, new AdminDashboardReportsRepository());
    const emptyRes = await emptyService.getReports(LIB_ID, undefined, 'thisYear');
    assert.equal(emptyRes.data.totalRevenueMinor, '0');
    assert.equal(emptyRes.data.netProfitMinor, '0');
    assert.equal(emptyRes.data.currencyCode, 'INR');
    assert.deepEqual(emptyRes.data.monthlySeries, []);

    const dbDown = new AdminDashboardReportsService(undefined, new AdminDashboardReportsRepository());
    await assert.rejects(() => dbDown.getReports(LIB_ID), AdminDashboardReportsDatabaseUnavailableException);

    const pg22P02 = new AdminDashboardReportsService(
      { isInitialized: true, manager: { query: async () => { throw Object.assign(new Error('bad uuid'), { code: '22P02' }); } } } as unknown as DataSource,
      new AdminDashboardReportsRepository(),
    );
    await assert.rejects(() => pg22P02.getReports(LIB_ID), AdminDashboardReportsValidationException);

    const logged: string[] = [];
    const origError = Logger.prototype.error;
    Logger.prototype.error = function (msg: unknown) {
      logged.push(String(msg));
    };
    try {
      const fail = new AdminDashboardReportsService(
        { isInitialized: true, manager: { query: async () => { throw Object.assign(new Error('db reset secret 9876543210'), { code: '57014' }); } } } as unknown as DataSource,
        new AdminDashboardReportsRepository(),
      );
      await assert.rejects(() => fail.getReports(LIB_ID), AdminDashboardReportsTransactionFailedException);
    } finally {
      Logger.prototype.error = origError;
    }
    assert.equal(logged.some((m) => m.includes('DASHBOARD_REPORTS_DB_ERROR name=Error pgCode=57014')), true);
    assert.equal(logged.some((m) => m.includes('9876543210')), false);
  });
});
