// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-members-coupons (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINMEMBERSCOUPONS_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-tests/fixtures/admin-members-coupons-8states.fixture.js';
import { createAdminMembersCouponsHarness } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-tests/harness/admin-members-coupons.harness.js';
import { mapAdminMembersCouponsListToRag } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons-rag.mapper.js';

describe('AdminMembersCoupons unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINMEMBERSCOUPONS_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSCOUPONS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminMembersCouponsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminMembersCouponsListToRag(ADMINMEMBERSCOUPONS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-members-coupons');
    assert.equal('email' in rag[0].metadata, false);
  });

});
