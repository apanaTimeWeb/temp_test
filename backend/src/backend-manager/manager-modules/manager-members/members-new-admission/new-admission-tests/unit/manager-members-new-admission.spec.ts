// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-members-new-admission (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSNEWADMISSION_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-tests/fixtures/manager-members-new-admission-8states.fixture.js';
import { createManagerMembersNewAdmissionHarness } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-tests/harness/manager-members-new-admission.harness.js';
import { mapManagerMembersNewAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission-rag.mapper.js';

describe('ManagerMembersNewAdmission unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSNEWADMISSION_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSNEWADMISSION_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersNewAdmissionHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersNewAdmissionListToRag(MANAGERMEMBERSNEWADMISSION_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-new-admission');
    assert.equal('email' in rag[0].metadata, false);
  });

});
