// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-referrals (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEREFERRALS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-tests/fixtures/admin-finance-referrals-8states.fixture.js';
import { createAdminFinanceReferralsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-tests/harness/admin-finance-referrals.harness.js';
import { mapAdminFinanceReferralsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-mappers/admin-finance-referrals-rag.mapper.js';

describe('AdminFinanceReferrals unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEREFERRALS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEREFERRALS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceReferralsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceReferralsListToRag(ADMINFINANCEREFERRALS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-referrals');
    assert.equal('email' in rag[0].metadata, false);
  });

});
