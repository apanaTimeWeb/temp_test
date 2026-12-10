// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-accounting-expenses (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERACCOUNTINGEXPENSES_8_STATES } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/fixtures/manager-accounting-expenses-8states.fixture.js';
import { createManagerAccountingExpensesHarness } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/harness/manager-accounting-expenses.harness.js';
import { mapManagerAccountingExpensesListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses-rag.mapper.js';

describe('ManagerAccountingExpenses unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERACCOUNTINGEXPENSES_8_STATES).length, 8);
    assert.equal(MANAGERACCOUNTINGEXPENSES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerAccountingExpensesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerAccountingExpensesListToRag(MANAGERACCOUNTINGEXPENSES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-accounting-expenses');
    assert.equal('email' in rag[0].metadata, false);
  });

});
