// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-accounting-financial-reports (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import { AdminAccountingFinancialReportsValidationException } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-exceptions/admin-accounting-financial-reports.exceptions.js';
import { AdminAccountingFinancialReportsRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-repositories/admin-accounting-financial-reports.repository.js';
import { AdminAccountingFinancialReportsService } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-services/admin-accounting-financial-reports.service.js';
import { ADMINACCOUNTINGFINANCIALREPORTS_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-tests/fixtures/admin-accounting-financial-reports-8states.fixture.js';
import { createAdminAccountingFinancialReportsHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-tests/harness/admin-accounting-financial-reports.harness.js';
import { mapAdminAccountingFinancialReportsListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-mappers/admin-accounting-financial-reports-rag.mapper.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminAccountingFinancialReports unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGFINANCIALREPORTS_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGFINANCIALREPORTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminAccountingFinancialReportsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminAccountingFinancialReportsListToRag(ADMINACCOUNTINGFINANCIALREPORTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-accounting-financial-reports');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('validates date range and computes P&L minor-unit totals with tenant predicates', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('total_income_minor')) {
          return [{ total_income_minor: '150000', total_expense_minor: '40000', total_refunds_minor: '10000' }];
        }
        if (sql.includes('FULL OUTER JOIN')) {
          return [{ month_key: '2026-12', income_minor: '150000', expense_minor: '40000' }];
        }
        return [{ category: 'Rent', amount_minor: '40000' }];
      },
    } as unknown as EntityManager;

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminAccountingFinancialReportsService(ds, new AdminAccountingFinancialReportsRepository());

    await assert.rejects(
      () => service.getFinancialReport(LIBRARY_ID, BRANCH_ID, '2026-12-31', '2026-12-01'),
      (err: unknown) => err instanceof AdminAccountingFinancialReportsValidationException,
    );

    const res = await service.getFinancialReport(LIBRARY_ID, BRANCH_ID, '2026-12-01', '2026-12-31');
    assert.equal(res.data.netProfitMinor, '100000');
    assert.equal(res.data.expenseByCategory[0]?.pct, 100);
    assert.equal(calls[0]?.params?.[0], LIBRARY_ID);
    assert.equal(calls[0]?.params?.[1], BRANCH_ID);
  });

});
