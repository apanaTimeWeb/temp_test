// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, BigInt P&L math, calendar-date validation, tenant timezone refunds, zero-expense guard, and safe error mapping.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import {
  AdminAccountingFinancialReportsDatabaseUnavailableException,
  AdminAccountingFinancialReportsInvalidDateRangeException,
  AdminAccountingFinancialReportsTransactionFailedException,
  AdminAccountingFinancialReportsValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-exceptions/admin-accounting-financial-reports.exceptions.js';
import { mapAdminAccountingFinancialReportsListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-mappers/admin-accounting-financial-reports-rag.mapper.js';
import { AdminAccountingFinancialReportsMapper } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-mappers/admin-accounting-financial-reports.mapper.js';
import { AdminAccountingFinancialReportsRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-repositories/admin-accounting-financial-reports.repository.js';
import { AdminAccountingFinancialReportsService } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-services/admin-accounting-financial-reports.service.js';
import { ADMINACCOUNTINGFINANCIALREPORTS_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-tests/fixtures/admin-accounting-financial-reports-8states.fixture.js';
import { createAdminAccountingFinancialReportsHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-tests/harness/admin-accounting-financial-reports.harness.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminAccountingFinancialReports unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGFINANCIALREPORTS_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGFINANCIALREPORTS_8_STATES.empty.total, 0);
    const meta = createAdminAccountingFinancialReportsHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII/secrets in RAG projection and builds descriptive report title', () => {
    const rag = mapAdminAccountingFinancialReportsListToRag([
      { totalIncomeMinor: '100', startDate: '2026-12-01', endDate: '2026-12-31', email: 'a@b.com', bankAccountNumber: '123', accessToken: 'tok' },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-accounting-financial-reports');
    assert.equal(rag[0].title, 'Financial Report 2026-12-01..2026-12-31');
    for (const k of ['email', 'bankAccountNumber', 'accessToken']) assert.equal(k in rag[0].metadata, false);
  });

  it('computes BigInt-exact P&L via typed mapper including zero-expense safety', () => {
    const big = AdminAccountingFinancialReportsMapper.toDomain(
      { libraryId: LIBRARY_ID },
      { total_income_minor: '900719925474099300', total_expense_minor: '0', total_refunds_minor: '300', currency: 'INR' },
      [{ month_key: '2026-12', income_minor: '900719925474099300', expense_minor: '0' }],
      [{ category: 'Misc', amount_minor: '0' }],
    );
    assert.equal(big.netProfitMinor, '900719925474099000');
    assert.equal(big.expenseByCategory[0]?.pct, 0);
  });

  it('rejects invalid UUID, impossible calendar date, inverted range, and unavailable DB', async () => {
    const service = new AdminAccountingFinancialReportsService(undefined, new AdminAccountingFinancialReportsRepository());
    await assert.rejects(() => service.getFinancialReport(undefined), (e: unknown) => e instanceof AdminAccountingFinancialReportsValidationException);
    await assert.rejects(() => service.getFinancialReport(LIBRARY_ID, undefined, '2026-02-31'), (e: unknown) => e instanceof AdminAccountingFinancialReportsValidationException);
    await assert.rejects(() => service.getFinancialReport(LIBRARY_ID, BRANCH_ID, '2026-12-31', '2026-12-01'), (e: unknown) => e instanceof AdminAccountingFinancialReportsInvalidDateRangeException);
    await assert.rejects(() => service.getFinancialReport(LIBRARY_ID, BRANCH_ID, '2026-12-01', '2026-12-31'), (e: unknown) => e instanceof AdminAccountingFinancialReportsDatabaseUnavailableException);
  });

  it('queries P&L with tenant_tz refund boundary, tie-breaker, parallel calls, and safe error mapping', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('total_income_minor')) {
          return [{ total_income_minor: '150000', total_expense_minor: '40000', total_refunds_minor: '10000', currency: 'INR' }];
        }
        if (sql.includes('FULL OUTER JOIN')) {
          return [{ month_key: '2026-12', income_minor: '150000', expense_minor: '40000' }];
        }
        return [{ category: 'Rent', amount_minor: '40000' }];
      },
    } as unknown as EntityManager;
    const service = new AdminAccountingFinancialReportsService({ isInitialized: true, manager } as unknown as DataSource, new AdminAccountingFinancialReportsRepository());

    const res = await service.getFinancialReport(LIBRARY_ID, BRANCH_ID, '2026-12-01', '2026-12-31');
    assert.equal(res.data.netProfitMinor, '100000');
    assert.equal(res.data.expenseByCategory[0]?.pct, 100);
    assert.ok(calls.some((c) => c.sql.includes('COALESCE(rf.processed_date, (rf.created_at AT TIME ZONE tenant_tz.tz)::date)')));
    assert.ok(calls.some((c) => c.sql.includes('ORDER BY SUM(amount_minor) DESC, category ASC')));
    assert.ok(calls.every((c) => !c.sql.includes("status::text <> 'REJECTED'")));
    assert.ok(calls.every((c) => c.sql.includes("status::text = 'APPROVED'")));
    assert.ok(calls.every((c) => c.sql.includes("report_currency AS") && c.sql.includes("admin_staff_payrolls") && c.sql.includes("admin_security_deposits")));
    assert.ok(calls.every((c) => c.sql.includes("GROUP BY currency ORDER BY COUNT(*) DESC, SUM(amount_minor) DESC, currency ASC LIMIT 1")));
    assert.ok(calls.filter((c) => c.sql.includes('FROM public.admin_refunds')).every((c) => c.sql.includes("status::text IN ('PROCESSED', 'DISBURSED')")));
    assert.equal(calls[0]?.params?.[0], LIBRARY_ID);
    assert.equal(calls[0]?.params?.[1], BRANCH_ID);

    const badUuidMgr = { query: async () => { throw Object.assign(new Error('SQL'), { code: '22P02' }); } } as unknown as EntityManager;
    const rawMgr = { query: async () => { throw new Error('postgres://secret-leak'); } } as unknown as EntityManager;
    await assert.rejects(() => new AdminAccountingFinancialReportsService({ isInitialized: true, manager: badUuidMgr } as unknown as DataSource, new AdminAccountingFinancialReportsRepository()).getFinancialReport(LIBRARY_ID), (e: unknown) => e instanceof AdminAccountingFinancialReportsValidationException);
    await assert.rejects(
      () => new AdminAccountingFinancialReportsService({ isInitialized: true, manager: rawMgr } as unknown as DataSource, new AdminAccountingFinancialReportsRepository()).getFinancialReport(LIBRARY_ID),
      (e: unknown) => e instanceof AdminAccountingFinancialReportsTransactionFailedException && !String(e.getResponse()).includes('secret-leak'),
    );
  });

  it('uses session-TZ-safe ::timestamp date_trunc with tenant_tz and zero non-canonical statuses (AD-U26-B19, AD-U26-B22)', async () => {
    const calls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        calls.push(sql);
        if (sql.includes('total_income_minor')) return [{ total_income_minor: '0', total_expense_minor: '0', total_refunds_minor: '0', currency: 'INR' }];
        return [];
      },
    } as unknown as EntityManager;
    const svc = new AdminAccountingFinancialReportsService({ isInitialized: true, manager } as unknown as DataSource, new AdminAccountingFinancialReportsRepository());
    await svc.getFinancialReport(LIBRARY_ID, BRANCH_ID);
    const monthlySql = calls.find((s) => s.includes('FULL OUTER JOIN')) ?? '';
    assert.match(monthlySql, /date_trunc\('month', payment_date::timestamp\)/);
    assert.match(monthlySql, /date_trunc\('month', expense_date::timestamp\)/);
    assert.match(monthlySql, /AT TIME ZONE tenant_tz\.tz\)::date\)::timestamp\)/);
    assert.doesNotMatch(calls.join('\n'), /'(SUCCESS|VERIFIED|SETTLED)'/);

    // Regression: empty tenant / zero rows preserves valid INR currency and empty arrays.
    const emptyRes = await svc.getFinancialReport(LIBRARY_ID, BRANCH_ID);
    assert.equal(emptyRes.data.totalIncomeMinor, '0');
    assert.equal(emptyRes.data.totalExpenseMinor, '0');
    assert.equal(emptyRes.data.totalRefundsMinor, '0');
    assert.equal(emptyRes.data.netProfitMinor, '0');
    assert.equal(emptyRes.data.currency, 'INR');
    assert.deepEqual(emptyRes.data.monthly, []);
    assert.deepEqual(emptyRes.data.expenseByCategory, []);
  });
});
