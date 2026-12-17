// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-lockers-matrix (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINLOCKERSMATRIX_8_STATES } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-tests/fixtures/admin-lockers-matrix-8states.fixture.js';
import { createAdminLockersMatrixHarness } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-tests/harness/admin-lockers-matrix.harness.js';
import { mapAdminLockersMatrixListToRag } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix-rag.mapper.js';
import { AdminLockersMatrixMapper } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';
import { AdminLockersMatrixRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix.repository.js';
import { AdminLockersMatrixBulkWriteRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-bulk-write.repository.js';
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

  it('hydrates student/branch details, strips studentPhone in RAG, clears key metadata on FREE vacate, and persists policy to DB', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const lockerId = '33333333-3333-4333-8333-333333333333';
    const memberId = '44444444-4444-4444-8444-444444444444';
    const updates: Array<{ sql: string; params: unknown[] }> = [];

    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        if (sql.includes('FROM public.admin_lockers l')) {
          return [{
            id: lockerId,
            library_id: libraryId,
            branch_id: branchId,
            branch_name: 'Central Library',
            locker_code: 'L-05',
            status: 'OCCUPIED',
            allotted_by_staff_id: null,
            allotted_by_manager: 'Desk Admin',
            allotted_member_id: memberId,
            student_name: 'Ananya Roy',
            smart_id: 'SL-505',
            student_phone: '9876543210',
            allotted_date: '2026-04-01',
            expiry_date: '2026-05-01',
            key_number: 'KEY-05',
            seat_number: 'A-10',
            lost_key_reported: false,
            lost_key_fine_minor: '0',
          }];
        }
        if (sql.includes('FROM public.branches WHERE')) return [{ id: branchId }];
        if (sql.includes('UPDATE public.admin_lockers')) {
          updates.push({ sql, params });
          return [[{
            id: lockerId,
            library_id: libraryId,
            branch_id: branchId,
            branch_name: 'Central Library',
            locker_code: 'L-05',
            status: 'FREE',
            allotted_by_staff_id: null,
            allotted_by_manager: null,
            allotted_member_id: null,
            student_name: null,
            smart_id: null,
            student_phone: null,
            allotted_date: null,
            expiry_date: null,
            key_number: null,
            seat_number: null,
            lost_key_reported: false,
            lost_key_fine_minor: '0',
          }], 1];
        }
        if (sql.includes('UPDATE public.admin_locker_policies')) {
          return [[], 0];
        }
        if (sql.includes('INSERT INTO public.admin_locker_policies')) {
          return [{
            id: '55555555-5555-4555-8555-555555555555',
            library_id: libraryId,
            branch_id: branchId,
            monthly_rent_minor: String(params[3]),
            security_deposit_minor: String(params[4]),
            lost_key_fee_minor: String(params[5]),
            late_fee_per_day_minor: String(params[6]),
            currency: String(params[7]),
            updated_at: new Date('2026-04-10T10:00:00Z'),
          }];
        }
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

    const listRes = await service.listLockers(libraryId, branchId, undefined, 1, 100, 'Ananya');
    assert.equal(listRes.data[0].studentName, 'Ananya Roy');
    assert.equal(listRes.data[0].branchName, 'Central Library');
    assert.equal(listRes.data[0].keyNumber, 'KEY-05');

    const rag = mapAdminLockersMatrixListToRag(listRes.data) as Array<{ metadata: Record<string, unknown> }>;
    assert.equal('studentPhone' in rag[0].metadata, false);

    const vacated = await service.updateLocker(libraryId, lockerId, { status: 'FREE' }, branchId);
    assert.equal(vacated.data.status, 'FREE');
    assert.equal(vacated.data.keyNumber, null);
    assert.equal(updates[0].params[8], true);

    const savedPolicy = await service.upsertPolicy(libraryId, {
      branchId,
      monthlyRentMinor: 35000,
      securityDepositMinor: 75000,
      lostKeyFeeMinor: 20000,
      lateFeePerDayMinor: 3000,
      currency: 'INR',
    });
    assert.equal(savedPolicy.data.monthlyRentMinor, '35000');
    assert.equal(savedPolicy.data.securityDepositMinor, '75000');
  });

  it('bulk generates lockers from X to Y while skipping existing codes and enforcing range bounds', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const mapper = new AdminLockersMatrixMapper();
    const repo = new AdminLockersMatrixRepository(mapper);
    const bulkRepo = new AdminLockersMatrixBulkWriteRepository(mapper);

    const insertedCodes: string[] = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('locker_code = ANY')) return [{ locker_code: 'L-02' }];
        if (sql.includes('INSERT INTO public.admin_lockers')) {
          const rows = [];
          for (let i = 3; i < params.length; i += 2) {
            insertedCodes.push(String(params[i]));
            rows.push({
              id: String(params[i - 1]),
              library_id: libraryId,
              branch_id: branchId,
              branch_name: 'Main Branch',
              locker_code: String(params[i]),
              status: 'FREE',
              allotted_by_staff_id: null,
              allotted_by_manager: null,
              allotted_member_id: null,
              allotted_date: null,
              expiry_date: null,
              key_number: null,
              seat_number: null,
              lost_key_reported: false,
              lost_key_fine_minor: '0',
            });
          }
          return rows;
        }
        if (sql.includes('FROM public.branches')) return [{ id: branchId }];
        return [];
      },
    } as unknown as EntityManager;

    const mockDs = {
      isInitialized: true,
      manager: mockManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(mockManager),
    } as unknown as DataSource;

    const service = new AdminLockersMatrixService(mockDs, repo, bulkRepo);
    await assert.rejects(
      () => service.bulkCreateLockers(libraryId, { branchId, prefix: 'L-', startNumber: 10, endNumber: 5 }),
      AdminLockersMatrixValidationException,
    );

    const bulkRes = await service.bulkCreateLockers(libraryId, { branchId, prefix: 'L-', startNumber: 1, endNumber: 3 });
    assert.equal(bulkRes.data.totalCreated, 2);
    assert.deepEqual(bulkRes.data.skippedCodes, ['L-02']);
    assert.deepEqual(insertedCodes, ['L-01', 'L-03']);
  });
});
