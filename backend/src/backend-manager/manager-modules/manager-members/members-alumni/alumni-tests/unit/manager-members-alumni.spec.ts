// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-members-alumni (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSALUMNI_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-tests/fixtures/manager-members-alumni-8states.fixture.js';
import { createManagerMembersAlumniHarness } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-tests/harness/manager-members-alumni.harness.js';
import { mapManagerMembersAlumniListToRag } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-mappers/manager-members-alumni-rag.mapper.js';

describe('ManagerMembersAlumni unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSALUMNI_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSALUMNI_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersAlumniHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersAlumniListToRag(MANAGERMEMBERSALUMNI_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-alumni');
    assert.equal('email' in rag[0].metadata, false);
  });

});
