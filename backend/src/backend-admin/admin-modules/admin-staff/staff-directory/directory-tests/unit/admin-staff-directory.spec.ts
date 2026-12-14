// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-staff-directory (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSTAFFDIRECTORY_8_STATES } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-tests/fixtures/admin-staff-directory-8states.fixture.js';
import { createAdminStaffDirectoryHarness } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-tests/harness/admin-staff-directory.harness.js';
import { mapAdminStaffDirectoryListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory-rag.mapper.js';
import { AdminStaffDirectoryRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory.repository.js';
import { AdminStaffDirectoryService } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory.service.js';
import {
  AdminStaffDirectoryConflictException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const STAFF_ID = '33333333-3333-4333-8333-333333333333';

describe('AdminStaffDirectory unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSTAFFDIRECTORY_8_STATES).length, 8);
    assert.equal(ADMINSTAFFDIRECTORY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminStaffDirectoryHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminStaffDirectoryListToRag(ADMINSTAFFDIRECTORY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-staff-directory');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('listStaff validates UUID/pagination and returns canonical meta', async () => {
    const repo = {
      listStaff: async () => ({ items: [], total: 0 }),
    } as unknown as AdminStaffDirectoryRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminStaffDirectoryService(ds, repo);

    await assert.rejects(() => service.listStaff('bad'), AdminStaffDirectoryValidationException);
    await assert.rejects(() => service.listStaff(LIB_ID, BRANCH_ID, undefined, undefined, { page: 0 }), AdminStaffDirectoryValidationException);

    const res = await service.listStaff(LIB_ID, BRANCH_ID, 'ACTIVE', undefined, { page: 1, limit: 25 });
    assert.equal(res.success, true);
    assert.equal(res.meta?.total, 0);
    assert.equal(res.meta?.limit, 25);
  });

  it('provisionMasterUser rejects existing platform email/username with 409 Conflict instead of overwriting password', async () => {
    const repo = new AdminStaffDirectoryRepository();
    const manager = {
      query: async () => [{ id: 'existing-user-id' }],
    } as unknown as EntityManager;

    await assert.rejects(
      () =>
        repo.provisionMasterUser(manager, {
          libraryId: LIB_ID,
          name: 'Vikram',
          email: 'owner@other.org',
          username: 'vikram',
          phone: '+919876543210',
          status: 'ACTIVE',
          passwordHash: 'salt:hash',
        }),
      AdminStaffDirectoryConflictException,
    );
  });

  it('updateStaff rejects blank name', async () => {
    const repo = {} as AdminStaffDirectoryRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminStaffDirectoryService(ds, repo);

    await assert.rejects(() => service.updateStaff(LIB_ID, STAFF_ID, { name: '   ' }), AdminStaffDirectoryValidationException);
  });
});
