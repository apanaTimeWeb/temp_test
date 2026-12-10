// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for manager-seats-matrix (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERSEATSMATRIX_8_STATES } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-tests/fixtures/manager-seats-matrix-8states.fixture.js';
import { createManagerSeatsMatrixHarness } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-tests/harness/manager-seats-matrix.harness.js';
import { mapManagerSeatsMatrixListToRag } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-mappers/manager-seats-matrix-rag.mapper.js';

describe('ManagerSeatsMatrix unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERSEATSMATRIX_8_STATES).length, 8);
    assert.equal(MANAGERSEATSMATRIX_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerSeatsMatrixHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerSeatsMatrixListToRag(MANAGERSEATSMATRIX_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-seats-matrix');
    assert.equal('email' in rag[0].metadata, false);
  });

});
