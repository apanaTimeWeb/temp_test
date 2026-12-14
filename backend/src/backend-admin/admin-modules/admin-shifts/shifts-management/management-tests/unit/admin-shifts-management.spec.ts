// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-shifts-management (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSHIFTSMANAGEMENT_8_STATES } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-tests/fixtures/admin-shifts-management-8states.fixture.js';
import { createAdminShiftsManagementHarness } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-tests/harness/admin-shifts-management.harness.js';
import { mapAdminShiftsManagementListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management-rag.mapper.js';
import { AdminShiftsManagementReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-read.repository.js';
import { AdminShiftsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-write.repository.js';
import { AdminShiftsManagementService } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-services/admin-shifts-management.service.js';
import {
  AdminShiftsManagementConflictException,
  AdminShiftsManagementNotFoundException,
  AdminShiftsManagementValidationException,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-exceptions/admin-shifts-management.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const SHIFT_ID = '33333333-3333-4333-8333-333333333333';

describe('AdminShiftsManagement unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSHIFTSMANAGEMENT_8_STATES).length, 8);
    assert.equal(ADMINSHIFTSMANAGEMENT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminShiftsManagementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminShiftsManagementListToRag(ADMINSHIFTSMANAGEMENT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-shifts-management');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('listShifts validates UUID/pagination and returns canonical meta', async () => {
    const readRepo = {
      listByLibraryId: async () => ({ items: [], total: 0 }),
    } as unknown as AdminShiftsManagementReadRepository;
    const writeRepo = {} as AdminShiftsManagementWriteRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminShiftsManagementService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.listShifts('bad'), AdminShiftsManagementValidationException);
    await assert.rejects(() => service.listShifts(LIB_ID, BRANCH_ID, { page: 0 }), AdminShiftsManagementValidationException);

    const res = await service.listShifts(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(res.success, true);
    assert.equal(res.meta?.total, 0);
    assert.equal(res.meta?.limit, 25);
  });

  it('createShift and updateShift validate blank names and branch existence', async () => {
    const readRepo = {
      branchExists: async () => false,
    } as unknown as AdminShiftsManagementReadRepository;
    const writeRepo = {} as AdminShiftsManagementWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminShiftsManagementService(ds, readRepo, writeRepo);

    await assert.rejects(
      () => service.createShift(LIB_ID, { branchId: BRANCH_ID, name: '  ', startTime: '06:00', endTime: '12:00', monthlyFeeMinor: 1000 }),
      AdminShiftsManagementValidationException,
    );
    await assert.rejects(
      () => service.createShift(LIB_ID, { branchId: BRANCH_ID, name: 'Morning', startTime: '06:00', endTime: '12:00', monthlyFeeMinor: 1000 }),
      AdminShiftsManagementNotFoundException,
    );
    await assert.rejects(
      () => service.updateShift(LIB_ID, SHIFT_ID, { name: '  ' }),
      AdminShiftsManagementValidationException,
    );
  });

  it('deleteShift blocks deletion when active members are assigned', async () => {
    let hasMembers = true;
    const readRepo = {
      hasActiveMembers: async () => hasMembers,
    } as unknown as AdminShiftsManagementReadRepository;
    const writeRepo = {
      softDeleteShift: async () => true,
    } as unknown as AdminShiftsManagementWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminShiftsManagementService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.deleteShift(LIB_ID, SHIFT_ID), AdminShiftsManagementConflictException);

    hasMembers = false;
    const ok = await service.deleteShift(LIB_ID, SHIFT_ID, BRANCH_ID);
    assert.equal(ok.data.deleted, true);
  });
});
