// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-settings-branches (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSBRANCHES_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-tests/fixtures/admin-settings-branches-8states.fixture.js';
import { createAdminSettingsBranchesHarness } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-tests/harness/admin-settings-branches.harness.js';
import { mapAdminSettingsBranchesListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches-rag.mapper.js';
import { AdminSettingsBranchesMapper } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';
import { AdminSettingsBranchesReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-read.repository.js';
import { AdminSettingsBranchesWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-write.repository.js';
import { AdminSettingsBranchesService } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-services/admin-settings-branches.service.js';
import {
  AdminSettingsBranchesNotFoundException,
  AdminSettingsBranchesValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-exceptions/admin-settings-branches.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminSettingsBranches unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSETTINGSBRANCHES_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSBRANCHES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSettingsBranchesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSettingsBranchesListToRag(ADMINSETTINGSBRANCHES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-settings-branches');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('listBranches validates UUIDs/pagination and returns SQL-paginated items with meta', async () => {
    const mapper = new AdminSettingsBranchesMapper();
    const readRepo = {
      listByLibraryId: async () => ({
        items: [
          {
            id: BRANCH_ID,
            libraryId: LIB_ID,
            branchId: BRANCH_ID,
            name: 'Main',
            code: 'MAIN',
            city: 'Delhi',
            address: null,
            phone: null,
            managerName: 'Vikram',
            timingLabel: '06:00 - 22:00',
            totalCapacity: 120,
            status: 'ACTIVE' as const,
            updatedAt: new Date().toISOString(),
          },
        ],
        total: 1,
      }),
    } as unknown as AdminSettingsBranchesReadRepository;
    const writeRepo = {} as AdminSettingsBranchesWriteRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminSettingsBranchesService(ds, readRepo, writeRepo, mapper);

    await assert.rejects(() => service.listBranches('bad-id'), AdminSettingsBranchesValidationException);
    await assert.rejects(() => service.listBranches(LIB_ID, undefined, { page: 0 }), AdminSettingsBranchesValidationException);

    const res = await service.listBranches(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(res.success, true);
    assert.equal(res.data.length, 1);
    assert.equal(res.meta?.total, 1);
  });

  it('upsertBranch throws NotFound for missing branch and preserves partial fields when omitted', async () => {
    const mapper = new AdminSettingsBranchesMapper();
    let exists = false;
    let capturedInput: Record<string, unknown> | null = null;
    const readRepo = {
      branchExists: async () => exists,
    } as unknown as AdminSettingsBranchesReadRepository;
    const writeRepo = {
      upsertBranchSetting: async (_m: EntityManager, input: Record<string, unknown>) => {
        capturedInput = input;
        return {
          id: BRANCH_ID,
          libraryId: LIB_ID,
          branchId: BRANCH_ID,
          managerName: 'Riya',
          timingLabel: null,
          totalCapacity: 100,
          status: 'INACTIVE' as const,
          updatedAt: new Date().toISOString(),
        };
      },
    } as unknown as AdminSettingsBranchesWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminSettingsBranchesService(ds, readRepo, writeRepo, mapper);

    await assert.rejects(() => service.upsertBranch(LIB_ID, BRANCH_ID, { managerName: 'Riya' }), AdminSettingsBranchesNotFoundException);

    exists = true;
    const res = await service.upsertBranch(LIB_ID, BRANCH_ID, { managerName: 'Riya', phone: '+91 9876543210', email: 'Main@Lib.IN' });
    assert.equal(res.success, true);
    assert.equal(capturedInput?.['totalCapacity'], null);
    assert.equal(capturedInput?.['status'], null);
    assert.equal(capturedInput?.['phone'], '+91 9876543210');
    assert.equal(capturedInput?.['email'], 'main@lib.in');
  });

  it('write repository upsertBranchSetting uses varchar status without invalid enum cast and persists phone/email/address', async () => {
    const mapper = new AdminSettingsBranchesMapper();
    const writeRepo = new AdminSettingsBranchesWriteRepository(mapper);
    let capturedSql = '';
    const mockManager = {
      query: async (sql: string) => {
        capturedSql = sql;
        return [
          {
            id: BRANCH_ID,
            library_id: LIB_ID,
            branch_id: BRANCH_ID,
            name: 'Central',
            code: 'CEN-01',
            address: '42 Main Rd',
            phone: '+91 9876543210',
            email: 'central@lib.in',
            manager_name: 'Riya',
            timing_label: '07:00 - 22:00',
            total_capacity: 150,
            status: 'ACTIVE',
            updated_at: new Date('2026-12-15T10:00:00.000Z'),
          },
        ];
      },
    } as unknown as EntityManager;

    const domain = await writeRepo.upsertBranchSetting(mockManager, {
      libraryId: LIB_ID,
      branchId: BRANCH_ID,
      managerName: 'Riya',
      timingLabel: '07:00 - 22:00',
      totalCapacity: 150,
      status: 'ACTIVE',
      phone: '+91 9876543210',
      email: 'central@lib.in',
      address: '42 Main Rd',
    });

    assert.equal(capturedSql.includes('admin_branch_settings_status_enum'), false);
    assert.equal(capturedSql.includes('support_phone'), true);
    assert.equal(capturedSql.includes('support_email'), true);
    assert.equal(capturedSql.includes('address_override'), true);
    assert.equal(domain.email, 'central@lib.in');
    assert.equal(domain.address, '42 Main Rd');
  });
});
