// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-members-group-admission (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSGROUPADMISSION_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-tests/fixtures/manager-members-group-admission-8states.fixture.js';
import { createManagerMembersGroupAdmissionHarness } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-tests/harness/manager-members-group-admission.harness.js';
import { mapManagerMembersGroupAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-mappers/manager-members-group-admission-rag.mapper.js';

describe('ManagerMembersGroupAdmission unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSGROUPADMISSION_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSGROUPADMISSION_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersGroupAdmissionHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersGroupAdmissionListToRag(MANAGERMEMBERSGROUPADMISSION_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-group-admission');
    assert.equal('email' in rag[0].metadata, false);
  });

});
