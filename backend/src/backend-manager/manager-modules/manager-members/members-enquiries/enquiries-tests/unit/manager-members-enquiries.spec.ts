// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-members-enquiries (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERMEMBERSENQUIRIES_8_STATES } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-tests/fixtures/manager-members-enquiries-8states.fixture.js';
import { createManagerMembersEnquiriesHarness } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-tests/harness/manager-members-enquiries.harness.js';
import { mapManagerMembersEnquiriesListToRag } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-mappers/manager-members-enquiries-rag.mapper.js';

describe('ManagerMembersEnquiries unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERMEMBERSENQUIRIES_8_STATES).length, 8);
    assert.equal(MANAGERMEMBERSENQUIRIES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerMembersEnquiriesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerMembersEnquiriesListToRag(MANAGERMEMBERSENQUIRIES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-members-enquiries');
    assert.equal('email' in rag[0].metadata, false);
  });

});
