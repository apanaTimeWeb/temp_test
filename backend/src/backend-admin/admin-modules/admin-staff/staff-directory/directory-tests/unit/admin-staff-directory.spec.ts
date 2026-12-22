// RESPONSIBILITY: Unit specification covering 8 states, actor checks, RAG envelope, targeted cache invalidation, PG enum casts, audit/outbox, and password resets for admin-staff-directory.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSTAFFDIRECTORY_8_STATES } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-tests/fixtures/admin-staff-directory-8states.fixture.js';
import { createAdminStaffDirectoryHarness } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-tests/harness/admin-staff-directory.harness.js';
import { mapAdminStaffDirectoryListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory-rag.mapper.js';
import { queryStaffActivity, queryStaffLoginHistory, queryStaffSessions, revokeStaffSessionInDb } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-audit-queries.repository.js';
import { AdminStaffDirectoryIdentityRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-identity.repository.js';
import { AdminStaffDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-read.repository.js';
import { AdminStaffDirectoryWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-write.repository.js';
import { AdminStaffDirectoryService } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory.service.js';
import {
  AdminStaffDirectoryConflictException,
  AdminStaffDirectoryUnauthorizedException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const STAFF_ID = '33333333-3333-4333-8333-333333333333';
const SESSION_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR = { actorId: '55555555-5555-4555-8555-555555555555', actorRole: 'ADMIN' };
const MASTER_USER_ID = '77777777-7777-4777-8777-777777777777';

describe('AdminStaffDirectory unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(ADMINSTAFFDIRECTORY_8_STATES).length, 8);
    assert.equal(ADMINSTAFFDIRECTORY_8_STATES.empty.total, 0);
    const meta = createAdminStaffDirectoryHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips extended PII and preserves envelope on ?format=rag', () => {
    const rag = mapAdminStaffDirectoryListToRag({
      success: true,
      message: 'ADMIN.STAFF_LISTED',
      statusCode: 200,
      requestId: 'req-1',
      meta: { total: 1, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      data: [{ ...ADMINSTAFFDIRECTORY_8_STATES.populated.items[0], username: 'vikram.s', bankDetails: { accountNoMasked: 'XXXX1234' }, ipAddress: '10.0.0.5' }],
    }) as { success: boolean; format: string; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(rag.success, true);
    assert.equal(rag.format, 'rag');
    assert.equal('email' in rag.data[0].metadata, false);
    assert.equal('username' in rag.data[0].metadata, false);
    assert.equal('bankDetails' in rag.data[0].metadata, false);
    assert.equal('ipAddress' in rag.data[0].metadata, false);
  });

  it('enforces actor 401, UUID/pagination validation, blank name reject, and driverError 23505->409', async () => {
    const readRepo = {
      listStaff: async () => ({ items: [], total: 0 }),
      findBranchName: async () => 'Main Branch',
      hasDuplicateStaff: async () => false,
    } as unknown as AdminStaffDirectoryReadRepository;
    const writeRepo = {
      createStaff: async () => { throw { driverError: { code: '23505' } }; },
    } as unknown as AdminStaffDirectoryWriteRepository;
    const ds = { isInitialized: true, manager: {}, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminStaffDirectoryService(ds, readRepo, writeRepo, {} as AdminStaffDirectoryIdentityRepository);

    await assert.rejects(() => service.listStaff('bad'), AdminStaffDirectoryValidationException);
    await assert.rejects(() => service.listStaff(LIB_ID, BRANCH_ID, undefined, undefined, { page: 0 }), AdminStaffDirectoryValidationException);
    await assert.rejects(() => service.updateStaff(LIB_ID, STAFF_ID, { name: '   ' }), AdminStaffDirectoryUnauthorizedException);
    await assert.rejects(() => service.updateStaff(LIB_ID, STAFF_ID, { name: '   ' }, BRANCH_ID, ACTOR), AdminStaffDirectoryValidationException);
    await assert.rejects(() => service.deleteStaff(LIB_ID, STAFF_ID, BRANCH_ID), AdminStaffDirectoryUnauthorizedException);
    await assert.rejects(
      () => service.createStaff(LIB_ID, { branchId: BRANCH_ID, name: 'Vikram', username: 'vikram', email: 'v@lib.test', phone: '9999999999' }, ACTOR),
      AdminStaffDirectoryConflictException,
    );
  });

  it('provisionMasterUser rejects existing platform email/username with 409 Conflict', async () => {
    const identityRepo = new AdminStaffDirectoryIdentityRepository();
    const manager = { query: async () => [{ id: 'existing-user-id' }] } as unknown as EntityManager;
    await assert.rejects(
      () => identityRepo.provisionMasterUser(manager, {
        libraryId: LIB_ID, name: 'Vikram', email: 'owner@other.org', username: 'vikram',
        phone: '+919876543210', status: 'ACTIVE', passwordHash: 'salt:hash',
      }),
      AdminStaffDirectoryConflictException,
    );
  });

  it('emits atomic audit_logs + outbox_events and performs targeted session invalidation', async () => {
    const audits: string[] = [];
    const outbox: string[] = [];
    const invalidatedSessions: Array<[string, string]> = [];
    const readRepo = {
      findStaffForUpdate: async () => ({ id: STAFF_ID, branch_id: BRANCH_ID, master_user_id: MASTER_USER_ID, name: 'Vikram', username: 'vikram', email: 'v@lib.test', phone: '99', status: 'ACTIVE' }),
    } as unknown as AdminStaffDirectoryReadRepository;
    const writeRepo = {
      updateStaff: async () => ({ ...ADMINSTAFFDIRECTORY_8_STATES.populated.items[0], status: 'SUSPENDED' }),
      softDeleteStaff: async () => ({ id: STAFF_ID }),
      writeAuditLog: async (_m: EntityManager, e: { operation: string }) => { audits.push(e.operation); },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { outbox.push(e.eventType); },
    } as unknown as AdminStaffDirectoryWriteRepository;
    const identityRepo = {
      invalidateRevokedSession: async (u: string, s: string) => { invalidatedSessions.push([u, s]); },
    } as unknown as AdminStaffDirectoryIdentityRepository;
    const txManager = { query: async () => [{ id: SESSION_ID, user_id: MASTER_USER_ID }] } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(txManager) } as unknown as DataSource;
    const service = new AdminStaffDirectoryService(ds, readRepo, writeRepo, identityRepo);

    await service.updateStaff(LIB_ID, STAFF_ID, { status: 'SUSPENDED' }, BRANCH_ID, ACTOR);
    await service.deleteStaff(LIB_ID, STAFF_ID, BRANCH_ID, ACTOR);
    await service.revokeSession(LIB_ID, SESSION_ID, BRANCH_ID, ACTOR);

    assert.deepEqual(audits, ['ADMIN.STAFF_DIRECTORY.STATUS_CHANGED', 'ADMIN.STAFF_DIRECTORY.DELETED', 'ADMIN.STAFF_DIRECTORY.SESSION_REVOKED']);
    assert.deepEqual(outbox, audits);
    assert.deepEqual(invalidatedSessions, [[MASTER_USER_ID, SESSION_ID]]);
  });

  it('resetPassword validates short password, revokes unexpired sessions, decouples superadmin dir write, and never logs password', async () => {
    const queries: string[] = [];
    const auditReasons: string[] = [];
    const outboxPayloads: Array<{ eventType: string; payload: Record<string, unknown> }> = [];
    const identityRepo = new AdminStaffDirectoryIdentityRepository();
    const invalidatedUsers: string[] = [];
    (identityRepo as unknown as { authContext: { invalidateUser: (id: string) => Promise<void> } }).authContext = {
      invalidateUser: async (id: string) => { invalidatedUsers.push(id); },
    };
    const writeRepo = {
      writeAuditLog: async (_m: EntityManager, e: { reason: string }) => { auditReasons.push(e.reason); },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string; payload: Record<string, unknown> }) => { outboxPayloads.push(e); },
    } as unknown as AdminStaffDirectoryWriteRepository;
    const txManager = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('FROM public.admin_staff')) return [{ id: STAFF_ID, branch_id: BRANCH_ID, master_user_id: MASTER_USER_ID, name: 'Paan Manager', username: 'paan.mgr', email: 'manager@paan.com', phone: '9900001111', status: 'ACTIVE' }];
        if (sql.includes('UPDATE public.users')) return [{ id: MASTER_USER_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(txManager) } as unknown as DataSource;
    const service = new AdminStaffDirectoryService(ds, {} as AdminStaffDirectoryReadRepository, writeRepo, identityRepo);

    await assert.rejects(() => service.resetPassword(LIB_ID, STAFF_ID, { mode: 'manual', password: 'short' }, BRANCH_ID, ACTOR), AdminStaffDirectoryValidationException);
    const res = await service.resetPassword(LIB_ID, STAFF_ID, { mode: 'manual', password: 'NewMgrPassword@2026', requirePasswordChange: false }, BRANCH_ID, ACTOR);
    assert.equal(res.data.temporaryPassword, 'NewMgrPassword@2026');
    assert.equal(auditReasons[0]?.includes('NewMgrPassword@2026'), false);
    assert.ok(queries.some((s) => s.includes('expires_at > NOW()')));
    assert.ok(queries.every((s) => !s.includes('superadmin_users_directory_records')));
    assert.equal(outboxPayloads[0]?.payload.masterUserId, MASTER_USER_ID);
    assert.deepEqual(invalidatedUsers, [MASTER_USER_ID]);
  });

  it('uses explicit PG enum casts, unexpired session checks, and deterministic tie-breakers', async () => {
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        if (sql.includes('UPDATE public.user_sessions')) return [{ id: SESSION_ID, user_id: MASTER_USER_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = new AdminStaffDirectoryReadRepository();
    await readRepo.listStaff(manager, LIB_ID, BRANCH_ID, 'ACTIVE', undefined, 10, 0);
    await queryStaffSessions(manager, LIB_ID, BRANCH_ID, STAFF_ID, 10, 0);
    await queryStaffLoginHistory(manager, LIB_ID, BRANCH_ID, STAFF_ID, 10, 0);
    await queryStaffActivity(manager, LIB_ID, BRANCH_ID, STAFF_ID, 10, 0);
    await revokeStaffSessionInDb(manager, LIB_ID, SESSION_ID, BRANCH_ID);

    const joined = sqls.join('\n');
    assert.match(joined, /::public\.admin_staff_status_enum/);
    assert.equal(joined.includes('INSERT INTO public.admin_staff'), false);
    assert.match(joined, /ORDER BY s\.created_at DESC, s\.id DESC/);
    assert.match(joined, /ORDER BY us\.last_seen_at DESC NULLS LAST, us\.started_at DESC, us\.id DESC/);
    assert.match(joined, /ORDER BY ula\.occurred_at DESC, ula\.id DESC/);
    assert.match(joined, /ORDER BY al\.occurred_at DESC, al\.id DESC/);
    assert.match(joined, /us\.expires_at IS NULL OR us\.expires_at > NOW\(\)/);
    assert.match(joined, /revision = us\.revision \+ 1/);
  });
});
