// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-finance-fines-payments (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCEFINESPAYMENTS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-tests/fixtures/manager-finance-fines-payments-8states.fixture.js';
import { createManagerFinanceFinesPaymentsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-tests/harness/manager-finance-fines-payments.harness.js';
import { mapManagerFinanceFinesPaymentsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments-rag.mapper.js';

describe('ManagerFinanceFinesPayments unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCEFINESPAYMENTS_8_STATES).length, 8);
    assert.equal(MANAGERFINANCEFINESPAYMENTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceFinesPaymentsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceFinesPaymentsListToRag(MANAGERFINANCEFINESPAYMENTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-fines-payments');
    assert.equal('email' in rag[0].metadata, false);
  });

});
