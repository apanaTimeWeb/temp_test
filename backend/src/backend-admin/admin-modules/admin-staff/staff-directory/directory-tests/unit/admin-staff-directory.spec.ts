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
    const invalidatedUsers: string[] = [];
    (repo as unknown as { authContext: { invalidateUser: (id: string) => Promise<void> } }).authContext = {
      invalidateUser: async (id: string) => {
        invalidatedUsers.push(id);
      },
    };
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

  it('strips extended PII keys (username, bankDetails, ipAddress) from RAG projection', () => {
    const rag = mapAdminStaffDirectoryListToRag([
      {
        ...ADMINSTAFFDIRECTORY_8_STATES.populated.items[0],
        username: 'vikram.s',
        bankDetails: { accountNoMasked: 'XXXX1234', ifsc: 'HDFC0001234', bankName: 'HDFC' },
        ipAddress: '10.0.0.5',
      },
    ]) as Array<{ metadata: Record<string, unknown> }>;

    assert.equal('username' in rag[0].metadata, false);
    assert.equal('bankDetails' in rag[0].metadata, false);
    assert.equal('ipAddress' in rag[0].metadata, false);
  });

  it('writes transactional audit logs on updateStaff, deleteStaff, and revokeSession', async () => {
    const auditEntries: Array<{ operation: string; actorId?: string | null; resourceId: string }> = [];
    const repo = {
      updateStaff: async () => ADMINSTAFFDIRECTORY_8_STATES.populated.items[0],
      softDeleteStaff: async () => ({ id: STAFF_ID }),
      revokeSession: async () => ({ id: '44444444-4444-4444-8444-444444444444' }),
      insertAuditLog: async (_m: EntityManager, entry: { operation: string; actorId?: string | null; resourceId: string }) => {
        auditEntries.push(entry);
      },
    } as unknown as AdminStaffDirectoryRepository;
    const ds = {
      isInitialized: true,
      manager: {},
      transaction: async (cb: (m: EntityManager) => Promise<unknown>) => cb({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminStaffDirectoryService(ds, repo);

    await service.updateStaff(LIB_ID, STAFF_ID, { status: 'SUSPENDED' }, BRANCH_ID, '55555555-5555-4555-8555-555555555555');
    await service.deleteStaff(LIB_ID, STAFF_ID, BRANCH_ID, '55555555-5555-4555-8555-555555555555');
    await service.revokeSession(LIB_ID, '44444444-4444-4444-8444-444444444444', BRANCH_ID, '55555555-5555-4555-8555-555555555555');

    assert.deepEqual(
      auditEntries.map((e) => e.operation),
      ['STAFF_STATUS_UPDATED', 'STAFF_DELETED', 'STAFF_SESSION_REVOKED'],
    );
    assert.equal(auditEntries[0]?.actorId, '55555555-5555-4555-8555-555555555555');
  });

  it('queries staff activity from public.audit_logs without nonexistent actor_role/detail columns', async () => {
    const calls: string[] = [];
    const repo = new AdminStaffDirectoryRepository();
    const invalidatedUsers: string[] = [];
    (repo as unknown as { authContext: { invalidateUser: (id: string) => Promise<void> } }).authContext = {
      invalidateUser: async (id: string) => {
        invalidatedUsers.push(id);
      },
    };
    const manager = {
      query: async (sql: string) => {
        calls.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        return [
          {
            id: 'act-1',
            staff_id: STAFF_ID,
            actor_name: 'Admin',
            operation: 'STAFF_UPDATED',
            outcome: 'SUCCESS',
            resource_type: 'STAFF',
            resource_id: STAFF_ID,
            detail: 'Updated staff profile',
            occurred_at: '2026-01-01T00:00:00.000Z',
          },
        ];
      },
    } as unknown as EntityManager;

    const result = await repo.listActivity(manager, LIB_ID, BRANCH_ID, STAFF_ID, 25, 0);
    assert.equal(result.total, 1);
    assert.equal(result.items[0]?.detail, 'Updated staff profile');
    assert.equal(calls.some((sql) => sql.includes('actor_role') || sql.includes('al.detail')), false);
    assert.equal(calls.some((sql) => sql.includes('al.reason AS detail')), true);
  });

  it('listStaff backfills missing library managers from role_user_assignments into public.admin_staff before listing', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const repo = new AdminStaffDirectoryRepository();
    const invalidatedUsers: string[] = [];
    (repo as unknown as { authContext: { invalidateUser: (id: string) => Promise<void> } }).authContext = {
      invalidateUser: async (id: string) => {
        invalidatedUsers.push(id);
      },
    };
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_staff')) return [];
        if (sql.includes('SELECT COUNT(*)')) return [{ total: 1 }];
        return [
          {
            id: STAFF_ID,
            library_id: LIB_ID,
            branch_id: BRANCH_ID,
            branch_name: 'Main Branch',
            master_user_id: '66666666-6666-4666-8666-666666666666',
            branch_manager_assignment_id: null,
            staff_code: 'MGR-666666',
            name: 'Paan Manager',
            username: 'paan.mgr',
            email: 'manager@paan.com',
            phone: 'N/A',
            role_label: 'Manager',
            status: 'ACTIVE',
            base_salary_minor: '0',
            currency: 'INR',
            last_active_at: null,
            bank_details: null,
            revision: 0,
            created_at: '2026-12-17T00:00:00.000Z',
            updated_at: '2026-12-17T00:00:00.000Z',
          },
        ];
      },
    } as unknown as EntityManager;

    const result = await repo.listStaff(manager, LIB_ID, BRANCH_ID, undefined, undefined, 25, 0);
    assert.equal(result.total, 1);
    assert.equal(result.items[0]?.email, 'manager@paan.com');
    assert.equal(calls[0]?.sql.includes('INSERT INTO public.admin_staff'), true);
    assert.ok(calls[0]?.sql.includes('FROM public.role_user_assignments rua'));
    assert.deepEqual(calls[0]?.params, [LIB_ID, BRANCH_ID]);
  });

  it('resetPassword validates short manual password, updates scrypt hash, revokes sessions, and logs STAFF_PASSWORD_RESET', async () => {
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const auditOps: Array<{ operation: string; reason: string }> = [];
    const repo = new AdminStaffDirectoryRepository();
    const invalidatedUsers: string[] = [];
    (repo as unknown as { authContext: { invalidateUser: (id: string) => Promise<void> } }).authContext = {
      invalidateUser: async (id: string) => {
        invalidatedUsers.push(id);
      },
    };
    const txManager = {
      query: async (sql: string, params?: unknown[]) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.admin_staff')) {
          return [{
            id: STAFF_ID,
            branch_id: BRANCH_ID,
            master_user_id: '77777777-7777-4777-8777-777777777777',
            name: 'Paan Manager',
            username: 'paan.mgr',
            email: 'manager@paan.com',
            phone: '9900001111',
            status: 'ACTIVE',
          }];
        }
        if (sql.includes('UPDATE public.users')) return [{ id: '77777777-7777-4777-8777-777777777777' }];
        return [];
      },
    } as unknown as EntityManager;

    repo.insertAuditLog = async (_m, entry) => {
      auditOps.push({ operation: entry.operation, reason: entry.reason });
    };

    const ds = {
      isInitialized: true,
      manager: txManager,
      transaction: async (cb: (m: EntityManager) => Promise<unknown>) => cb(txManager),
    } as unknown as DataSource;
    const service = new AdminStaffDirectoryService(ds, repo);

    await assert.rejects(
      () => service.resetPassword(LIB_ID, STAFF_ID, { mode: 'manual', password: 'short' }),
      AdminStaffDirectoryValidationException,
    );

    const res = await service.resetPassword(
      LIB_ID,
      STAFF_ID,
      { mode: 'manual', password: 'NewMgrPassword@2026', requirePasswordChange: false },
      BRANCH_ID,
      '55555555-5555-4555-8555-555555555555',
    );

    assert.equal(res.success, true);
    assert.equal(res.data.temporaryPassword, 'NewMgrPassword@2026');
    assert.equal(res.data.mustChangePassword, false);
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.users') && q.params?.includes(false)));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.user_sessions') && q.sql.includes('REVOKED')));
    assert.ok(queries.some((q) => q.sql.includes('UPDATE public.superadmin_users_directory_records')));
    assert.equal(auditOps[0]?.operation, 'STAFF_PASSWORD_RESET');
    assert.equal(auditOps[0]?.reason.includes('NewMgrPassword@2026'), false);
    assert.deepEqual(invalidatedUsers, ['77777777-7777-4777-8777-777777777777']);
  });
});
