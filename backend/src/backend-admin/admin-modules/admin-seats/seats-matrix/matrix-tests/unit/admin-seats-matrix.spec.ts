// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-seats-matrix (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSEATSMATRIX_8_STATES } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-tests/fixtures/admin-seats-matrix-8states.fixture.js';
import { createAdminSeatsMatrixHarness } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-tests/harness/admin-seats-matrix.harness.js';
import { mapAdminSeatsMatrixListToRag } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-mappers/admin-seats-matrix-rag.mapper.js';
import { AdminSeatsMatrixRepository } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix.repository.js';
import { AdminSeatsMatrixService } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-services/admin-seats-matrix.service.js';
import {
  AdminSeatsMatrixConflictException,
  AdminSeatsMatrixNotFoundException,
  AdminSeatsMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const SEAT_ID = '33333333-3333-4333-8333-333333333333';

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

  it('getMatrix rejects invalid libraryId and invalid pagination', async () => {
    const repo = new AdminSeatsMatrixRepository();
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminSeatsMatrixService(ds, repo);

    await assert.rejects(() => service.getMatrix('bad-uuid'), AdminSeatsMatrixValidationException);
    await assert.rejects(() => service.getMatrix(LIB_ID, BRANCH_ID, { page: 0 }), AdminSeatsMatrixValidationException);
  });

  it('getMatrix returns paginated matrix cells with meta', async () => {
    const repo = {
      getSeatMatrix: async () => ({
        items: ADMINSEATSMATRIX_8_STATES.populated.items,
        total: 1,
      }),
    } as unknown as AdminSeatsMatrixRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminSeatsMatrixService(ds, repo);

    const res = await service.getMatrix(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(res.success, true);
    assert.equal(res.data.length, 1);
    assert.equal(res.meta?.total, 1);
    assert.equal(res.meta?.limit, 25);
  });

  it('updateStatus blocks marking FREE when seat has active member and throws NotFound when missing', async () => {
    let activeMember = true;
    let updateResult = true;
    const repo = {
      hasActiveMember: async () => activeMember,
      updateSeatStatus: async () => updateResult,
    } as unknown as AdminSeatsMatrixRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminSeatsMatrixService(ds, repo);

    await assert.rejects(() => service.updateStatus(LIB_ID, SEAT_ID, { status: 'FREE' }), AdminSeatsMatrixConflictException);

    activeMember = false;
    updateResult = false;
    await assert.rejects(() => service.updateStatus(LIB_ID, SEAT_ID, { status: 'FREE' }), AdminSeatsMatrixNotFoundException);

    updateResult = true;
    const ok = await service.updateStatus(LIB_ID, SEAT_ID, { status: 'MAINTENANCE' }, BRANCH_ID);
    assert.equal(ok.data.status, 'MAINTENANCE');
  });

  it('repository getSeatMatrix maps occupancyStatus accurately from hardware and expiry', async () => {
    const soon = new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10);
    const later = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
    let call = 0;
    const manager = {
      query: async () => {
        call += 1;
        if (call === 1) return [{ total: 4 }];
        return [
          { id: '1', seat_code: 'S1', zone_label: 'A', shift_id: null, branch_id: BRANCH_ID, hardware_status: 'MAINTENANCE', student_name: null, member_code: null, shift_name: null, expiry_date: null },
          { id: '2', seat_code: 'S2', zone_label: 'A', shift_id: null, branch_id: BRANCH_ID, hardware_status: 'OCCUPIED', student_name: 'Riya', member_code: 'M1', shift_name: 'Morning', expiry_date: soon },
          { id: '3', seat_code: 'S3', zone_label: 'A', shift_id: null, branch_id: BRANCH_ID, hardware_status: 'OCCUPIED', student_name: 'Aman', member_code: 'M2', shift_name: 'Morning', expiry_date: later },
          { id: '4', seat_code: 'S4', zone_label: 'A', shift_id: null, branch_id: BRANCH_ID, hardware_status: 'FREE', student_name: null, member_code: null, shift_name: null, expiry_date: null },
        ];
      },
    } as unknown as EntityManager;

    const repo = new AdminSeatsMatrixRepository();
    const res = await repo.getSeatMatrix(manager, LIB_ID, BRANCH_ID, 50, 0);
    assert.equal(res.total, 4);
    assert.deepEqual(
      res.items.map((i) => i.occupancyStatus),
      ['maintenance', 'expiring', 'occupied', 'free'],
    );
  });
});
