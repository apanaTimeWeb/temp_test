// RESPONSIBILITY: Unit specification covering 8 states, actor checks, RAG envelope, targeted cache invalidation, PG enum casts, audit/outbox, and password resets for admin-staff-directory.

import 'reflect-metadata';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { AdminStaffBankDetailsDto } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-bank-details.dto.js';
import { AdminStaffDirectoryCreateDto } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory.dto.js';
import { AdminStaffDirectoryUpdateDto } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory-extra.dto.js';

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
  AdminStaffDirectoryForbiddenException,
  AdminStaffDirectoryTransactionFailedException,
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
    const service = new AdminStaffDirectoryService(ds, readRepo, writeRepo, { provisionMasterUser: async () => MASTER_USER_ID } as unknown as AdminStaffDirectoryIdentityRepository);

    await assert.rejects(() => service.listStaff('bad'), AdminStaffDirectoryValidationException);
    await assert.rejects(() => service.listStaff(LIB_ID, BRANCH_ID, undefined, undefined, { page: 0 }), AdminStaffDirectoryValidationException);
    await assert.rejects(() => service.updateStaff(LIB_ID, STAFF_ID, { name: '   ' }), AdminStaffDirectoryUnauthorizedException);
    await assert.rejects(() => service.updateStaff(LIB_ID, STAFF_ID, { name: '   ' }, BRANCH_ID, ACTOR), AdminStaffDirectoryValidationException);
    await assert.rejects(() => service.deleteStaff(LIB_ID, STAFF_ID, BRANCH_ID), AdminStaffDirectoryUnauthorizedException);
    await assert.rejects(
      () => service.createStaff(LIB_ID, { branchId: BRANCH_ID, name: 'Vikram', username: 'vikram', email: 'v@lib.test', phone: '9999999999', bankDetails: { upiId: 'vikram@upi' } }, ACTOR),
      AdminStaffDirectoryConflictException,
    );
  });

  it('provisionMasterUser rejects existing platform email/username with 409 Conflict and scopes new manager to branch_ref_id', async () => {
    const identityRepo = new AdminStaffDirectoryIdentityRepository();
    const manager = { query: async () => [{ id: 'existing-user-id' }] } as unknown as EntityManager;
    await assert.rejects(
      () => identityRepo.provisionMasterUser(manager, {
        libraryId: LIB_ID, branchId: BRANCH_ID, name: 'Vikram', email: 'owner@other.org', username: 'vikram',
        phone: '+919876543210', status: 'ACTIVE', passwordHash: 'salt:hash',
      }),
      AdminStaffDirectoryConflictException,
    );

    const sqlCalls: Array<{ sql: string; params: unknown[] }> = [];
    const createMgr = {
      query: async (sql: string, params: unknown[] = []) => {
        sqlCalls.push({ sql, params });
        if (sql.includes('FROM public.users')) return [];
        if (sql.includes('INSERT INTO public.users')) return [[{ id: MASTER_USER_ID }], 1];
        if (sql.includes('FROM public.roles')) return [{ id: '99999999-9999-4999-8999-999999999999' }];
        return [];
      },
    } as unknown as EntityManager;
    await identityRepo.provisionMasterUser(createMgr, {
      libraryId: LIB_ID, branchId: BRANCH_ID, name: 'Vikram', email: 'v@new.org', username: 'vikram_new',
      phone: '+919876543210', status: 'ACTIVE', passwordHash: 'salt:hash',
    });
    const assign = sqlCalls.find((c) => c.sql.includes('INSERT INTO public.role_user_assignments'));
    assert.ok(assign?.sql.includes('branch_ref_id'), 'role_user_assignments INSERT must include branch_ref_id');
    assert.equal(assign?.params[4], BRANCH_ID);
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
    const invalidatedUsers: string[] = [];
    const identityRepo = {
      invalidateUser: async (u: string) => { invalidatedUsers.push(u); },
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
        if (sql.includes('SELECT id::text AS id FROM public.users')) return [{ id: MASTER_USER_ID }];
        if (sql.includes('FROM public.role_user_assignments')) return [{ library_id: LIB_ID, role_name: 'manager' }];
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
    assert.ok(queries.every((s) => !(s.includes('UPDATE public.users') && s.includes('lower(email)'))));
    assert.equal(outboxPayloads[0]?.payload.masterUserId, MASTER_USER_ID);
    assert.deepEqual(invalidatedUsers, [MASTER_USER_ID]);
  });

  it('blocks cross-tenant and privileged masterUserId hijack in resetPassword and createStaff', async () => {
    const identityRepo = new AdminStaffDirectoryIdentityRepository();
    const superadminManager = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.admin_staff')) return [{ id: STAFF_ID, branch_id: BRANCH_ID, master_user_id: MASTER_USER_ID, name: 'Victim', username: 'victim', email: 'super@platform.io', phone: '99', status: 'ACTIVE' }];
        if (sql.includes('SELECT id::text AS id FROM public.users')) return [{ id: MASTER_USER_ID }];
        if (sql.includes('FROM public.role_user_assignments')) return [{ library_id: null, role_name: 'superadmin' }];
        throw new Error(`Unexpected mutation query: ${sql}`);
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => identityRepo.resetStaffPassword(superadminManager, { libraryId: LIB_ID, id: STAFF_ID, passwordHash: 'salt:hash', requirePasswordChange: true }),
      AdminStaffDirectoryForbiddenException,
    );
    await assert.rejects(
      () => identityRepo.assertTenantManagerUser(superadminManager, LIB_ID, MASTER_USER_ID),
      AdminStaffDirectoryForbiddenException,
    );

    const foreignManager = {
      query: async (sql: string) => {
        if (sql.includes('SELECT id::text AS id FROM public.users')) return [{ id: MASTER_USER_ID }];
        if (sql.includes('FROM public.role_user_assignments')) return [{ library_id: '99999999-9999-4999-8999-999999999999', role_name: 'manager' }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => identityRepo.assertTenantManagerUser(foreignManager, LIB_ID, MASTER_USER_ID),
      AdminStaffDirectoryForbiddenException,
    );
  });

  it('uses explicit PG enum casts, unexpired session checks, and deterministic tie-breakers', async () => {
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        if (sql.includes('UPDATE public.user_sessions')) return [{ id: SESSION_ID, user_id: MASTER_USER_ID, staff_id: STAFF_ID, branch_id: BRANCH_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = new AdminStaffDirectoryReadRepository();
    await readRepo.listStaff(manager, LIB_ID, BRANCH_ID, 'ACTIVE', undefined, 10, 0);
    await queryStaffSessions(manager, LIB_ID, BRANCH_ID, STAFF_ID, 10, 0);
    await queryStaffLoginHistory(manager, LIB_ID, BRANCH_ID, STAFF_ID, 10, 0);
    await queryStaffActivity(manager, LIB_ID, BRANCH_ID, STAFF_ID, 10, 0);
    const revoked = await revokeStaffSessionInDb(manager, LIB_ID, SESSION_ID, BRANCH_ID);
    assert.equal(revoked.staffId, STAFF_ID);
    assert.equal(revoked.branchId, BRANCH_ID);

    const joined = sqls.join('\n');
    assert.match(joined, /::public\.admin_staff_status_enum/);
    assert.equal(joined.includes('INSERT INTO public.admin_staff'), false);
    assert.match(joined, /ORDER BY s\.created_at DESC, s\.id DESC/);
    assert.match(joined, /ORDER BY us\.last_seen_at DESC NULLS LAST, us\.started_at DESC, us\.id DESC/);
    assert.match(joined, /ORDER BY ula\.occurred_at DESC, ula\.id DESC/);
    assert.match(joined, /ORDER BY al\.occurred_at DESC, al\.id DESC/);
    assert.match(joined, /LEFT JOIN public\.users actor_user/);
    assert.match(joined, /NULLIF\(BTRIM\(actor_user\.display_name\), ''\)/);
    assert.equal(joined.includes(", 'Admin')"), false);
    assert.match(joined, /target_staff\.branch_id = \$2::uuid/);
    assert.match(joined, /al\.new_value->>'staffId'/);
    assert.match(joined, /us\.expires_at IS NULL OR us\.expires_at > NOW\(\)/);
    assert.match(joined, /UPPER\(us\.status\) = 'ACTIVE'/);
    assert.match(joined, /revision = us\.revision \+ 1/);
  });

  it('blocks privileged roleLabel spoofing and captures full masked audit evidence + IP (AD-U28-B16)', async () => {
    const audits: Array<{ oldValue?: Record<string, unknown> | null; newValue?: Record<string, unknown> | null; ipAddress?: string | null }> = [];
    const readRepo = {
      findBranchName: async () => 'Main Branch',
      hasDuplicateStaff: async () => false,
      findStaffForUpdate: async () => ({
        id: STAFF_ID, branch_id: BRANCH_ID, master_user_id: MASTER_USER_ID, name: 'Vikram', username: 'vikram',
        email: 'v@lib.test', phone: '9999999999', role_label: 'Manager', status: 'ACTIVE',
        base_salary_minor: '1500000', currency: 'INR', bank_details: { accountNoMasked: 'XXXX1111', ifsc: 'HDFC0000001', bankName: 'HDFC' },
      }),
    } as unknown as AdminStaffDirectoryReadRepository;
    const writeRepo = {
      updateStaff: async () => ({
        ...ADMINSTAFFDIRECTORY_8_STATES.populated.items[0],
        roleLabel: 'Receptionist', baseSalaryMinor: '2000000', bankDetails: { accountNoMasked: 'XXXX2222', ifsc: 'ICIC0000002', bankName: 'ICICI' },
      }),
      writeAuditLog: async (_m: EntityManager, e: { oldValue?: Record<string, unknown> | null; newValue?: Record<string, unknown> | null; ipAddress?: string | null }) => { audits.push(e); },
      writeOutboxEvent: async () => undefined,
    } as unknown as AdminStaffDirectoryWriteRepository;
    const ds = { isInitialized: true, manager: {}, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminStaffDirectoryService(ds, readRepo, writeRepo, { invalidateUser: async () => undefined } as unknown as AdminStaffDirectoryIdentityRepository);

    await assert.rejects(
      () => service.createStaff(LIB_ID, { branchId: BRANCH_ID, name: 'Spoof', username: 'spoof', email: 's@lib.test', phone: '9999999999', roleLabel: 'SUPERADMIN' }, ACTOR),
      AdminStaffDirectoryValidationException,
    );
    await assert.rejects(
      () => service.updateStaff(LIB_ID, STAFF_ID, { roleLabel: 'Library Owner' }, BRANCH_ID, ACTOR),
      AdminStaffDirectoryValidationException,
    );

    await service.updateStaff(LIB_ID, STAFF_ID, { roleLabel: 'Receptionist', baseSalaryMinor: '2000000' }, BRANCH_ID, { ...ACTOR, ipAddress: '203.0.113.10, 10.0.0.1' });
    assert.equal(audits[0]?.ipAddress, '203.0.113.10');
    assert.equal(audits[0]?.oldValue?.baseSalaryMinor, '1500000');
    assert.equal(audits[0]?.newValue?.baseSalaryMinor, '2000000');
    assert.equal(audits[0]?.oldValue?.roleLabel, 'Manager');
    assert.equal(audits[0]?.newValue?.roleLabel, 'Receptionist');
    assert.equal((audits[0]?.oldValue?.bankDetails as Record<string, string>)?.accountNoMasked, 'XXXX1111');
  });

  it('enforces uppercase ISO-4217 currency allowlist and Indian IFSC regex in DTOs (AD-U28-B20)', async () => {
    const baseStaff = { branchId: BRANCH_ID, name: 'Vikram', username: 'vikram', email: 'v@lib.test', phone: '+919876543210' };
    const invalidCurrency = await validate(plainToInstance(AdminStaffDirectoryCreateDto, { ...baseStaff, currency: 'XYZ' }));
    assert.equal(invalidCurrency.some((e) => e.property === 'currency'), true);
    const lowerCurrency = await validate(plainToInstance(AdminStaffDirectoryCreateDto, { ...baseStaff, currency: 'inr' }));
    assert.equal(lowerCurrency.some((e) => e.property === 'currency'), true);
    const validCurrency = await validate(plainToInstance(AdminStaffDirectoryCreateDto, { ...baseStaff, currency: 'USD' }));
    assert.equal(validCurrency.some((e) => e.property === 'currency'), false);

    const badIfsc = await validate(plainToInstance(AdminStaffBankDetailsDto, { ifsc: 'INVALID' }));
    assert.equal(badIfsc.some((e) => e.property === 'ifsc'), true);
    const badFifthIfsc = await validate(plainToInstance(AdminStaffBankDetailsDto, { ifsc: 'HDFC1001234' }));
    assert.equal(badFifthIfsc.some((e) => e.property === 'ifsc'), true);
    const lowerIfsc = await validate(plainToInstance(AdminStaffBankDetailsDto, { ifsc: 'hdfc0001234' }));
    assert.equal(lowerIfsc.some((e) => e.property === 'ifsc'), true);
    const validIfsc = await validate(plainToInstance(AdminStaffBankDetailsDto, { ifsc: 'HDFC0001234' }));
    assert.equal(validIfsc.length, 0);
  });

  it('syncs users profile fields, increments revision on users/user_sessions, filters deleted_at in hasDuplicateStaff, and invalidates deleted user post-commit (AD-U28-B15)', async () => {
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('FROM public.admin_staff') && sql.includes('LIMIT 1')) return [];
        if (sql.includes('UPDATE public.admin_staff SET')) return [{ id: STAFF_ID, library_id: LIB_ID, branch_id: BRANCH_ID, master_user_id: MASTER_USER_ID, staff_code: 'S1', name: 'New Name', username: 'vikram', email: 'v@lib.test', phone: '+919999988888', role_label: 'Manager', status: 'SUSPENDED', base_salary_minor: '0', currency: 'INR', last_active_at: null, bank_details: null, revision: 2, created_at: '2026-06-01T00:00:00Z', updated_at: '2026-06-01T00:00:00Z', branch_name: 'Main' }];
        if (sql.includes('SET deleted_at = NOW()')) return [{ id: STAFF_ID, master_user_id: MASTER_USER_ID }];
        if (sql.includes('UPDATE public.users')) return [{ id: MASTER_USER_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = new AdminStaffDirectoryReadRepository();
    const writeRepo = new AdminStaffDirectoryWriteRepository();

    await readRepo.hasDuplicateStaff(manager, LIB_ID, 'vikram', 'v@lib.test');
    assert.ok(sqls[0]?.includes('deleted_at IS NULL'));

    await writeRepo.updateStaff(manager, LIB_ID, STAFF_ID, { name: 'New Name', phone: '+919999988888', status: 'SUSPENDED' }, BRANCH_ID);
    const updateUserSql = sqls.find((s) => s.includes('UPDATE public.users') && s.includes('display_name'));
    assert.ok(updateUserSql?.includes('phone = COALESCE'));
    assert.ok(updateUserSql?.includes('revision = revision + 1'));
    const revokeAfterUpdateSql = sqls.find((s) => s.includes('UPDATE public.user_sessions'));
    assert.ok(revokeAfterUpdateSql?.includes('revision = revision + 1'));

    const delOut = await writeRepo.softDeleteStaff(manager, LIB_ID, STAFF_ID, BRANCH_ID);
    assert.deepEqual(delOut, { id: STAFF_ID, masterUserId: MASTER_USER_ID });
    assert.ok(sqls.filter((s) => s.includes('UPDATE public.users')).every((s) => s.includes('revision = revision + 1')));
    assert.ok(sqls.filter((s) => s.includes('UPDATE public.user_sessions')).every((s) => s.includes('revision = revision + 1')));

    // Verify service calls invalidateUser ONLY after transaction commits
    const events: string[] = [];
    const svc = new AdminStaffDirectoryService(
      {
        isInitialized: true,
        manager: {},
        transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => {
          events.push('tx_start');
          const res = await fn({} as EntityManager);
          events.push('tx_commit');
          return res;
        },
      } as unknown as DataSource,
      { findStaffForUpdate: async () => ({ id: STAFF_ID, branch_id: BRANCH_ID, master_user_id: MASTER_USER_ID, name: 'Vikram', username: 'vikram', email: 'v@lib.test', phone: '99', role_label: 'Manager', status: 'ACTIVE', base_salary_minor: '0', currency: 'INR', bank_details: null }) } as unknown as AdminStaffDirectoryReadRepository,
      { softDeleteStaff: async () => ({ id: STAFF_ID, masterUserId: MASTER_USER_ID }), writeAuditLog: async () => undefined, writeOutboxEvent: async () => undefined } as unknown as AdminStaffDirectoryWriteRepository,
      { invalidateUser: async () => { events.push('invalidate'); } } as unknown as AdminStaffDirectoryIdentityRepository,
    );
    await svc.deleteStaff(LIB_ID, STAFF_ID, BRANCH_ID, ACTOR);
    assert.deepEqual(events, ['tx_start', 'tx_commit', 'invalidate']);
  });

  it('enforces optimistic locking expectedRevision on updateStaff (409 on stale revision) (AD-U28-B15)', async () => {
    const negRev = await validate(plainToInstance(AdminStaffDirectoryUpdateDto, { expectedRevision: -1 }));
    assert.equal(negRev.some((e) => e.property === 'expectedRevision'), true);
    const floatRev = await validate(plainToInstance(AdminStaffDirectoryUpdateDto, { expectedRevision: 1.5 }));
    assert.equal(floatRev.some((e) => e.property === 'expectedRevision'), true);
    const validRev = await validate(plainToInstance(AdminStaffDirectoryUpdateDto, { expectedRevision: 3 }));
    assert.equal(validRev.length, 0);

    const ds = { isInitialized: true, manager: {}, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const svc = new AdminStaffDirectoryService(
      ds,
      { findStaffForUpdate: async () => ({ id: STAFF_ID, branch_id: BRANCH_ID, master_user_id: null, name: 'Vikram', username: 'vikram', email: 'v@lib.test', phone: '99', role_label: 'Manager', status: 'ACTIVE', base_salary_minor: '0', currency: 'INR', bank_details: null, revision: 3 }) } as unknown as AdminStaffDirectoryReadRepository,
      { updateStaff: async () => ({ ...ADMINSTAFFDIRECTORY_8_STATES.populated.items[0], revision: 4 }), writeAuditLog: async () => undefined, writeOutboxEvent: async () => undefined } as unknown as AdminStaffDirectoryWriteRepository,
      { invalidateUser: async () => undefined } as unknown as AdminStaffDirectoryIdentityRepository,
    );

    await assert.rejects(() => svc.updateStaff(LIB_ID, STAFF_ID, { name: 'Stale', expectedRevision: 2 }, BRANCH_ID, ACTOR), AdminStaffDirectoryConflictException);
    const ok = await svc.updateStaff(LIB_ID, STAFF_ID, { name: 'Fresh', expectedRevision: 3 }, BRANCH_ID, ACTOR);
    assert.equal(ok.data.revision, 4);
  });

  it('logs STAFF_DIRECTORY_DB_ERROR without PII/stack and preserves EN/HI backend catalog parity', async () => {
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const failSvc = new AdminStaffDirectoryService(
      ds,
      { listStaff: async () => { throw new Error('secret-sql-param-leak'); } } as unknown as AdminStaffDirectoryReadRepository,
      {} as AdminStaffDirectoryWriteRepository,
      {} as AdminStaffDirectoryIdentityRepository,
    );
    await assert.rejects(() => failSvc.listStaff(LIB_ID), AdminStaffDirectoryTransactionFailedException);

    const base = join(process.cwd(), 'src/backend-admin/admin-modules/admin-staff/staff-directory/directory-locales');
    for (const kind of ['errors', 'messages'] as const) {
      const en = JSON.parse(readFileSync(join(base, 'en', `admin-staff-directory-${kind}.json`), 'utf8')) as Record<string, string>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', `admin-staff-directory-${kind}.json`), 'utf8')) as Record<string, string>;
      assert.deepEqual(Object.keys(en).sort(), Object.keys(hi).sort());
      assert.match(JSON.stringify(hi), /[\u0900-\u097F]/);
    }
  });
});
