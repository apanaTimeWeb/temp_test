// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-lockers-matrix (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINLOCKERSMATRIX_8_STATES } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-tests/fixtures/admin-lockers-matrix-8states.fixture.js';
import { createAdminLockersMatrixHarness } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-tests/harness/admin-lockers-matrix.harness.js';
import { mapAdminLockersMatrixListToRag } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix-rag.mapper.js';

describe('AdminLockersMatrix unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINLOCKERSMATRIX_8_STATES).length, 8);
    assert.equal(ADMINLOCKERSMATRIX_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminLockersMatrixHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminLockersMatrixListToRag(ADMINLOCKERSMATRIX_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-lockers-matrix');
    assert.equal('email' in rag[0].metadata, false);
  });

});
