// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-refunds (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEREFUNDS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-tests/fixtures/admin-finance-refunds-8states.fixture.js';
import { createAdminFinanceRefundsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-tests/harness/admin-finance-refunds.harness.js';
import { mapAdminFinanceRefundsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds-rag.mapper.js';

describe('AdminFinanceRefunds unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEREFUNDS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEREFUNDS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceRefundsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceRefundsListToRag(ADMINFINANCEREFUNDS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-refunds');
    assert.equal('email' in rag[0].metadata, false);
  });

});
