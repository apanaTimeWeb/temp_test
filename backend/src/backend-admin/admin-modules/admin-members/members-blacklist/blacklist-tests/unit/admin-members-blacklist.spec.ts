// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-members-blacklist (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINMEMBERSBLACKLIST_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-tests/fixtures/admin-members-blacklist-8states.fixture.js';
import { createAdminMembersBlacklistHarness } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-tests/harness/admin-members-blacklist.harness.js';
import { mapAdminMembersBlacklistListToRag } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist-rag.mapper.js';

describe('AdminMembersBlacklist unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINMEMBERSBLACKLIST_8_STATES).length, 8);
    assert.equal(ADMINMEMBERSBLACKLIST_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminMembersBlacklistHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminMembersBlacklistListToRag(ADMINMEMBERSBLACKLIST_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-members-blacklist');
    assert.equal('email' in rag[0].metadata, false);
  });

});
