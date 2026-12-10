// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-members-plans (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINMEMBERSPLANS_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-tests/fixtures/admin-members-plans-8states.fixture.js';
import { createAdminMembersPlansHarness } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-tests/harness/admin-members-plans.harness.js';
import { mapAdminMembersPlansListToRag } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans-rag.mapper.js';

describe('AdminMembersPlans unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINMEMBERSPLANS_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSPLANS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminMembersPlansHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminMembersPlansListToRag(ADMINMEMBERSPLANS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-members-plans');
    assert.equal('email' in rag[0].metadata, false);
  });

});
