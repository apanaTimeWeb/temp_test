// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-seats-matrix (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSEATSMATRIX_8_STATES } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-tests/fixtures/admin-seats-matrix-8states.fixture.js';
import { createAdminSeatsMatrixHarness } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-tests/harness/admin-seats-matrix.harness.js';
import { mapAdminSeatsMatrixListToRag } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-mappers/admin-seats-matrix-rag.mapper.js';

describe('AdminSeatsMatrix unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSEATSMATRIX_8_STATES).length, 8);
    assert.equal(ADMINSEATSMATRIX_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSeatsMatrixHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSeatsMatrixListToRag(ADMINSEATSMATRIX_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-seats-matrix');
    assert.equal('email' in rag[0].metadata, false);
  });

});
