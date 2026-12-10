// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-finance-subscriptions (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCESUBSCRIPTIONS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-tests/fixtures/manager-finance-subscriptions-8states.fixture.js';
import { createManagerFinanceSubscriptionsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-tests/harness/manager-finance-subscriptions.harness.js';
import { mapManagerFinanceSubscriptionsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions-rag.mapper.js';

describe('ManagerFinanceSubscriptions unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCESUBSCRIPTIONS_8_STATES).length, 8);
    assert.equal(MANAGERFINANCESUBSCRIPTIONS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceSubscriptionsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceSubscriptionsListToRag(MANAGERFINANCESUBSCRIPTIONS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-subscriptions');
    assert.equal('email' in rag[0].metadata, false);
  });

});
