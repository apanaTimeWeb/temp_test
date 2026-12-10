// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-finance-payment-promises (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCEPAYMENTPROMISES_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-tests/fixtures/manager-finance-payment-promises-8states.fixture.js';
import { createManagerFinancePaymentPromisesHarness } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-tests/harness/manager-finance-payment-promises.harness.js';
import { mapManagerFinancePaymentPromisesListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-mappers/manager-finance-payment-promises-rag.mapper.js';

describe('ManagerFinancePaymentPromises unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCEPAYMENTPROMISES_8_STATES).length, 8);
    assert.equal(MANAGERFINANCEPAYMENTPROMISES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinancePaymentPromisesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinancePaymentPromisesListToRag(MANAGERFINANCEPAYMENTPROMISES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-payment-promises');
    assert.equal('email' in rag[0].metadata, false);
  });

});
