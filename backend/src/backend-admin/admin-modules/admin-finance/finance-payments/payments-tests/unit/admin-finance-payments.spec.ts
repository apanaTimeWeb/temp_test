// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-payments (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEPAYMENTS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/fixtures/admin-finance-payments-8states.fixture.js';
import { createAdminFinancePaymentsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/harness/admin-finance-payments.harness.js';
import { mapAdminFinancePaymentsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments-rag.mapper.js';

describe('AdminFinancePayments unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEPAYMENTS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEPAYMENTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinancePaymentsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinancePaymentsListToRag(ADMINFINANCEPAYMENTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-payments');
    assert.equal('email' in rag[0].metadata, false);
  });

});
