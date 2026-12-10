// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-accounting-expenses (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINACCOUNTINGEXPENSES_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-tests/fixtures/admin-accounting-expenses-8states.fixture.js';
import { createAdminAccountingExpensesHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-tests/harness/admin-accounting-expenses.harness.js';
import { mapAdminAccountingExpensesListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-rag.mapper.js';

describe('AdminAccountingExpenses unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGEXPENSES_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGEXPENSES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminAccountingExpensesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminAccountingExpensesListToRag(ADMINACCOUNTINGEXPENSES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-accounting-expenses');
    assert.equal('email' in rag[0].metadata, false);
  });

});
