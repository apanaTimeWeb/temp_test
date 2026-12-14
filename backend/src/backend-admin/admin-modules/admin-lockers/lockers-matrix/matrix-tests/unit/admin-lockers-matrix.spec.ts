// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-lockers-matrix (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINLOCKERSMATRIX_8_STATES } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-tests/fixtures/admin-lockers-matrix-8states.fixture.js';
import { createAdminLockersMatrixHarness } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-tests/harness/admin-lockers-matrix.harness.js';
import { mapAdminLockersMatrixListToRag } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix-rag.mapper.js';
import { AdminLockersMatrixMapper } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';
import { AdminLockersMatrixRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix.repository.js';
import { AdminLockersMatrixService } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-services/admin-lockers-matrix.service.js';
import {
  AdminLockersMatrixConflictException,
  AdminLockersMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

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

  it('fails closed on missing libraryId, returns paginated meta, and prevents duplicate active locker assignment', async () => {
    const mockManager = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)')) return [{ total: '5' }];
        if (sql.includes('allotted_member_id = $3::uuid')) return [{ id: '99999999-9999-4999-8999-999999999999' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = {
      isInitialized: true,
      manager: mockManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(mockManager),
    } as unknown as DataSource;
    const repo = new AdminLockersMatrixRepository(new AdminLockersMatrixMapper());
    const service = new AdminLockersMatrixService(mockDs, repo);

    await assert.rejects(() => service.listLockers(undefined), AdminLockersMatrixValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const lockerId = '22222222-2222-4222-8222-222222222222';
    const memberId = '33333333-3333-4333-8333-333333333333';
    const res = await service.listLockers(libraryId, undefined, 'FREE', 2, 10, 'L-');
    assert.equal(res.meta?.total, 5);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);

    await assert.rejects(
      () => service.updateLocker(libraryId, lockerId, { status: 'OCCUPIED', allottedMemberId: memberId }),
      AdminLockersMatrixConflictException,
    );
  });
});
