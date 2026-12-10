// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-communication-complaints (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINCOMMUNICATIONCOMPLAINTS_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-tests/fixtures/admin-communication-complaints-8states.fixture.js';
import { createAdminCommunicationComplaintsHarness } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-tests/harness/admin-communication-complaints.harness.js';
import { mapAdminCommunicationComplaintsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints-rag.mapper.js';

describe('AdminCommunicationComplaints unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONCOMPLAINTS_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONCOMPLAINTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminCommunicationComplaintsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminCommunicationComplaintsListToRag(ADMINCOMMUNICATIONCOMPLAINTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-communication-complaints');
    assert.equal('email' in rag[0].metadata, false);
  });

});
