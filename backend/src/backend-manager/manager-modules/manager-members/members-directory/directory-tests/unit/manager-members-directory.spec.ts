// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-members-directory (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSDIRECTORY_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/fixtures/manager-members-directory-8states.fixture.js';
import { createManagerMembersDirectoryHarness } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/harness/manager-members-directory.harness.js';
import { mapManagerMembersDirectoryListToRag } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory-rag.mapper.js';

describe('ManagerMembersDirectory unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSDIRECTORY_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSDIRECTORY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersDirectoryHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersDirectoryListToRag(MANAGERMEMBERSDIRECTORY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-directory');
    assert.equal('email' in rag[0].metadata, false);
  });

});
