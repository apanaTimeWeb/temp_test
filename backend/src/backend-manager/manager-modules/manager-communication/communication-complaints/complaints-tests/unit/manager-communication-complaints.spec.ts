// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-communication-complaints (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-tests/fixtures/manager-communication-complaints-8states.fixture.js';
import { createManagerCommunicationComplaintsHarness } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-tests/harness/manager-communication-complaints.harness.js';
import { mapManagerCommunicationComplaintsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-mappers/manager-communication-complaints-rag.mapper.js';

describe('ManagerCommunicationComplaints unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES).length, 8);
    assert.equal(MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerCommunicationComplaintsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerCommunicationComplaintsListToRag(MANAGERCOMMUNICATIONCOMPLAINTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-communication-complaints');
    assert.equal('email' in rag[0].metadata, false);
  });

});
