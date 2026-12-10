// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-accounting-financial-reports (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINACCOUNTINGFINANCIALREPORTS_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-tests/fixtures/admin-accounting-financial-reports-8states.fixture.js';
import { createAdminAccountingFinancialReportsHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-tests/harness/admin-accounting-financial-reports.harness.js';
import { mapAdminAccountingFinancialReportsListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-mappers/admin-accounting-financial-reports-rag.mapper.js';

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

});
