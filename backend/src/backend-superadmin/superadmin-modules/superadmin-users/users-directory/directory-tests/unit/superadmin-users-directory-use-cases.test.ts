// RESPONSIBILITY: Expanded unit tests for users-directory (use cases, staff sync, Rule 50 events, soft-delete resurrection guard, LIKE escaping, post-commit invalidation, deduped WhatsApp, RAG hygiene, and DTO class-validator bounds).

import assert from 'node:assert/strict';
import 'reflect-metadata';
import test from 'node:test';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import type { DataSource } from 'typeorm';

import type { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SUPERADMIN_USERS_DIRECTORY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-events.constants.js';
import { SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-bulk-whatsapp-dispatch-request.dto.js';
import { SuperadminUsersDirectoryFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-filter.dto.js';
import { SuperadminUsersDirectoryUserCreateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-user-create-request.dto.js';
import { SuperadminUsersDirectoryUserUpdateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-dto/superadmin-users-directory-user-update-request.dto.js';
import {
  SuperadminUsersDirectoryConflictException,
  SuperadminUsersDirectoryForbiddenException,
  SuperadminUsersDirectoryInternalException,
  SuperadminUsersDirectoryNotFoundException,
  SuperadminUsersDirectoryValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import { SuperadminUsersDirectoryRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-rag.mapper.js';
import { SuperadminUsersDirectoryResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-mappers/superadmin-users-directory-response.mapper.js';
import {
  buildDirectoryWhereClause,
  escapeDirectoryLikePattern,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-query.helpers.js';
import {
  mapDirectoryPgError,
  normalizeAuditMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.helpers.js';
import { SuperadminUsersDirectorySearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.js';
import { createUsersDirectoryHarness } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-tests/harness/users-directory.harness.js';

test('users-directory lists, creates user, updates with USER_UPDATED event, dispatches deduped whatsapp, and emits RAG', async () => {
  const { userService, whatsappService, stubs, actor } = createUsersDirectoryHarness();

  const dir = await userService.list(actor, {});
  assert.ok('items' in dir);
  assert.equal(dir.total, 3);
  assert.equal(dir.summary.lockedCount, 1);

  const created = await userService.create(actor, {
    name: 'Neha Gupta', username: 'neha.gupta', email: 'neha@vikramshila.in', phone: '+919811111104', role: 'Admin', branch: 'Vikramshila South', twoFactor: true,
  });
  assert.equal(created.success, true);
  assert.equal(created.eventType, SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_CREATED);
  assert.equal(stubs.auditLog.length, 1);

  const updated = await userService.update(actor, 'usr-002', { branch: 'Takshila Annex' });
  assert.equal(updated.eventType, SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_UPDATED);
  const statusChanged = await userService.updateStatus(actor, 'usr-002', { status: 'Suspended' });
  assert.equal(statusChanged.eventType, SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_UPDATED);

  const wa = await whatsappService.execute(actor, {
    userIds: ['usr-001', 'usr-001', 'usr-003'],
    message: 'Security audit reminder',
  });
  assert.equal(wa.dispatchedCount, 1);
  assert.equal(wa.skippedCount, 1);

  const rag = await userService.list(actor, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /# Superadmin Users Directory/);
});

test('users-directory repository fails closed & hides raw SQL error messages', async () => {
  const repo = new SuperadminUsersDirectorySearchRepository(undefined);
  await assert.rejects(() => repo.allAsync(), (err: unknown) => err instanceof SuperadminUsersDirectoryInternalException);
  await assert.rejects(() => repo.findByIdAsync('usr-001'), (err: unknown) => err instanceof SuperadminUsersDirectoryInternalException);

  const failingDs = { isInitialized: true, query: async () => { throw new Error('relation "secret_users" missing'); } } as unknown as DataSource;
  await assert.rejects(
    () => new SuperadminUsersDirectorySearchRepository(failingDs).allAsync(),
    (err: unknown) => err instanceof SuperadminUsersDirectoryInternalException && err.message === 'USERS.DIRECTORY.QUERY_FAILED',
  );
  assert.throws(() => mapDirectoryPgError({ code: '22P02' }, 'USERS.DIRECTORY.QUERY_FAILED'), (err: unknown) => err instanceof SuperadminUsersDirectoryValidationException);
  assert.throws(() => mapDirectoryPgError({ code: '23505' }, 'USERS.DIRECTORY.PERSIST_FAILED'), (err: unknown) => err instanceof SuperadminUsersDirectoryConflictException);
});

test('users-directory LIKE escaping, parenthesized deleted_at, and fail-closed audit role', async () => {
  assert.equal(escapeDirectoryLikePattern('50%_\\x'), '50\\%\\_\\\\x');
  const where = buildDirectoryWhereClause({ search: '50%_off', page: 1, limit: 20 });
  assert.ok(where.whereClause.includes("ESCAPE '\\'"));
  assert.equal(where.params[0], '%50\\%\\_off%');
  assert.throws(() => normalizeAuditMeta({ actorId: 'a', roleId: ' ', permissions: [], requestId: 'r' }), (err: unknown) => err instanceof SuperadminUsersDirectoryForbiddenException);

  const calls: Array<{ sql: string }> = [];
  const ds = { isInitialized: true, query: async (sql: string) => { calls.push({ sql }); return []; } } as unknown as DataSource;
  await new SuperadminUsersDirectorySearchRepository(ds).findByUsernameOrEmailAsync('alice', 'alice@example.com');
  assert.match(calls[0].sql, /WHERE deleted_at IS NULL AND \(LOWER\(username\) = LOWER\(\$1\) OR LOWER\(email\) = LOWER\(\$2\)\)/);
});

test('users-directory softDelete removes user, blocks self-delete, and invalidates cache AFTER commit', async () => {
  const { userService, stubs, actor } = createUsersDirectoryHarness();
  await assert.rejects(() => userService.softDelete(actor, actor.actorId), /own active account/i);
  const deleted = await userService.softDelete(actor, 'usr-001');
  assert.equal(deleted.operation, 'delete');
  assert.equal(stubs.auditLog.at(-1)?.operation, 'IDENTITY.USER.DELETED');

  const events: string[] = [];
  const userId = '33333333-3333-4333-8333-333333333333';
  const ds = {
    isInitialized: true,
    transaction: async (cb: (tx: { query: (sql: string) => Promise<unknown> }) => Promise<unknown>) => {
      const res = await cb({
        query: async (sql: string) => {
          events.push(`sql:${sql.slice(0, 12)}`);
          if (sql.includes('FOR UPDATE')) {
            return [{ id: userId, display_name: 'A', username: 'a', email: 'a@x.com', role: 'Admin', branch: 'HQ', two_factor: false, status: 'Active', updated_at: '2026-12-17T00:00:00.000Z' }];
          }
          return [];
        },
      });
      events.push('tx:committed');
      return res;
    },
  } as unknown as DataSource;
  const authCtx = { invalidateUser: async () => { events.push('cache:invalidated'); } } as unknown as CoreAuthorizationContextService;
  await new SuperadminUsersDirectorySearchRepository(ds, authCtx).softDeleteByIdAsync(userId, {
    actorId: '44444444-4444-4444-8444-444444444444', roleId: 'SUPERADMIN', permissions: [], requestId: '55555555-5555-4555-8555-555555555555',
  });
  assert.ok(events.indexOf('tx:committed') < events.indexOf('cache:invalidated'));
});

test('users-directory saveWithAuditAsync blocks soft-delete resurrection, emits Rule 50 events, and syncs Manager staff', async () => {
  const queries: Array<{ sql: string; params?: unknown[] }> = [];
  const libId = '11111111-1111-4111-8111-111111111111';
  const branchId = '22222222-2222-4222-8222-222222222222';
  const userId = '33333333-3333-4333-8333-333333333333';
  const actorId = '44444444-4444-4444-8444-444444444444';
  const makeTx = (existingStaff: Array<{ id: string; branch_id: string }> = []) => ({
    query: async (sql: string, params?: unknown[]) => {
      queries.push({ sql, params });
      if (sql.includes('FROM public.users WHERE deleted_at IS NULL') && sql.includes('FOR UPDATE')) return [{ id: userId }];
      if (sql.includes('INSERT INTO public.superadmin_users_directory_records')) return [{ id: userId }];
      if (sql.includes('UPDATE public.superadmin_users_directory_records') && sql.includes('RETURNING')) return [{ id: userId }];
      if (sql.includes('INSERT INTO public.users')) return [{ id: userId }];
      if (sql.includes('UPDATE public.users') && sql.includes('RETURNING')) return [{ id: userId }];
      if (sql.includes('FROM public.roles')) return [{ id: 'role-manager-id' }];
      if (sql.includes('FROM public.libraries')) return [{ id: libId }];
      if (sql.includes('FROM public.role_user_assignments')) return [{ id: 'assign-1', library_id: libId }];
      if (sql.includes('FROM public.branches')) return [{ id: branchId, exact_match: true }];
      if (sql.includes('FROM public.admin_staff')) return existingStaff;
      if (sql.includes('FROM public.users u')) {
        return [{ id: userId, display_name: 'Paan Manager', username: 'paan.mgr', email: 'manager@paan.com', phone: '+919900001111', role: 'Manager', library_id: libId, branch: 'Main Branch', two_factor: false, status: 'Active', is_temporary_password: false, updated_at: '2026-12-17T00:00:00.000Z' }];
      }
      if (sql.includes('FROM public.users WHERE id =')) return [{ 1: 1 }];
      return [];
    },
  });
  let nextStaff: Array<{ id: string; branch_id: string }> = [];
  const ds = { isInitialized: true, query: makeTx().query, transaction: async (cb: (m: ReturnType<typeof makeTx>) => Promise<unknown>) => cb(makeTx(nextStaff)) } as unknown as DataSource;
  const repo = new SuperadminUsersDirectorySearchRepository(ds);
  const actorCtx = { actorId, roleId: 'SUPERADMIN', permissions: ['superadmin.users.directory.create'], requestId: '55555555-5555-4555-8555-555555555555' };

  await repo.saveWithAuditAsync({
    record: { id: userId, name: 'Paan Manager', username: 'paan.mgr', email: 'manager@paan.com', phone: '+919900001111', role: 'Manager', libraryId: libId, branch: 'Main Branch', twoFactor: false, status: 'Active', updatedAt: '2026-12-17T00:00:00.000Z' },
    operation: 'CREATE_DIRECTORY_USER', actor: actorCtx, passwordHash: 'salt:hash',
  });
  assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.admin_staff')));
  assert.ok(queries.some((q) => q.sql.includes('outbox_events') && q.params?.[2] === SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_CREATED));

  queries.length = 0;
  nextStaff = [{ id: 'staff-1', branch_id: branchId }];
  await repo.updateByIdAsync(userId, { status: 'Suspended' }, actorCtx, 'UPDATE_DIRECTORY_USER_STATUS');
  assert.ok(queries.some((q) => q.sql.includes('UPDATE public.user_sessions') && q.sql.includes('REVOKED')));
  assert.ok(queries.some((q) => q.sql.includes('outbox_events') && q.params?.[2] === SUPERADMIN_USERS_DIRECTORY_EVENTS.USER_UPDATED));

  queries.length = 0;
  await repo.updateByIdAsync(userId, { status: 'Active' }, actorCtx, 'UPDATE_DIRECTORY_USER_STATUS');
  assert.ok(queries.some((q) => q.sql.includes('UPDATE public.superadmin_security_account_locks SET locked = false')));

  const missingUpdateDs = { isInitialized: true, transaction: async (cb: (tx: { query: () => Promise<unknown> }) => Promise<unknown>) => cb({ query: async () => [] }) } as unknown as DataSource;
  await assert.rejects(
    () => new SuperadminUsersDirectorySearchRepository(missingUpdateDs).saveWithAuditAsync({
      record: { id: userId, name: 'Ghost', username: 'ghost', email: 'g@x.com', role: 'Admin', branch: 'HQ', twoFactor: false, status: 'Active', updatedAt: '2026-12-17T00:00:00.000Z' },
      operation: 'UPDATE_DIRECTORY_USER', actor: actorCtx,
    }),
    (err: unknown) => err instanceof SuperadminUsersDirectoryNotFoundException,
  );
});

test('users-directory RAG sanitizes newlines/pipes & DTO class-validator bounds work', () => {
  const rag = new SuperadminUsersDirectoryRagMapper().toRagDocument(
    new SuperadminUsersDirectoryResponseMapper().toDirectoryResponse({
      items: [{ id: 'u1', name: 'Alice\n# Injected | Name', username: 'alice', email: 'alice@example.com', role: 'Admin', branch: 'HQ|1', twoFactor: true, status: 'Active', updatedAt: '2026-12-17T00:00:00.000Z' }],
      total: 1, page: 1, limit: 20, summary: { totalUsers: 1, activeCount: 1, lockedCount: 0, twoFactorEnabledCount: 1, superAdminCount: 0 },
    }),
  );
  assert.ok(!rag.document.includes('\n# Injected'));
  assert.ok(!rag.document.includes('alice@example.com'));

  assert.ok(validateSync(plainToInstance(SuperadminUsersDirectoryFilterDto, { page: 10001, limit: 101, format: 'xml' })).length >= 3);
  assert.ok(validateSync(plainToInstance(SuperadminUsersDirectoryUserCreateRequestDto, { name: '', username: 'ab', email: 'bad', role: 'SuperAdmin', branch: '', twoFactor: 'no' })).length >= 4);
  assert.ok(validateSync(plainToInstance(SuperadminUsersDirectoryUserUpdateRequestDto, { status: 'Invalid' })).length >= 1);
  assert.ok(validateSync(plainToInstance(SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto, { userIds: [], message: '' })).length >= 2);
});

test('users-directory security service & repository enforce self-lock guard, honest reset-password, MFA reset, and session revocation', async () => {
  const { SuperadminUsersDirectoryAuthorizationService } = await import('@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-authorization.service.js');
  const { SuperadminUsersDirectorySecurityService } = await import('@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-security.service.js');
  const { SuperadminUsersDirectorySecurityRepository } = await import('@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-security.repository.js');

  const actorId = '44444444-4444-4444-8444-444444444444';
  const targetId = '33333333-3333-4333-8333-333333333333';
  const sessionId = '66666666-6666-4666-8666-666666666666';
  const actor = { actorId, roleId: 'SUPERADMIN', permissions: ['superadmin.users.directory.view', 'superadmin.users.directory.update'], requestId: '55555555-5555-4555-8555-555555555555' };
  const events: string[] = [];
  const authCtx = {
    invalidateUser: async () => { events.push('invalidateUser'); },
    invalidateSession: async () => { events.push('invalidateSession'); },
  } as unknown as CoreAuthorizationContextService;

  const executedSqls: string[] = [];
  const ds = {
    isInitialized: true,
    transaction: async (cb: (tx: { query: (sql: string) => Promise<unknown> }) => Promise<unknown>) => {
      const res = await cb({
        query: async (sql: string) => {
          executedSqls.push(sql);
          if (sql.includes('SELECT id::text AS id FROM public.users WHERE id =')) return [{ id: targetId }];
          if (sql.includes('UPDATE public.users SET is_temporary_password = true')) return [{ email: 'target@example.com' }];
          if (sql.includes('UPDATE public.user_sessions') && sql.includes('RETURNING')) return [{ id: sessionId }];
          return [];
        },
      });
      events.push('txCommitted');
      return res;
    },
  } as unknown as DataSource;

  const repo = new SuperadminUsersDirectorySecurityRepository(ds, authCtx);
  const service = new SuperadminUsersDirectorySecurityService(new SuperadminUsersDirectoryAuthorizationService(), repo);

  await assert.rejects(() => service.lockAccount(actor, actorId, { locked: true, reason: 'Self lock test' }), /CANNOT_SELF_LOCK/);
  const locked = await service.lockAccount(actor, targetId, { locked: true, reason: 'Suspicious activity' });
  assert.equal(locked.locked, true);
  assert.equal(locked.revokedSessions, 1);
  assert.ok(events.indexOf('txCommitted') < events.indexOf('invalidateUser'));

  const pwd = await service.markPasswordReset(actor, targetId);
  assert.equal(pwd.emailDispatched, false);
  assert.equal(pwd.temporaryPasswordRequired, true);
  assert.match(pwd.message, /not configured/i);

  executedSqls.length = 0;
  const mfa = await service.resetMfa(actor, targetId);
  assert.equal(mfa.mfaEnabled, false);
  assert.ok(executedSqls.some((s) => s.includes("UPDATE public.user_mfa_enrollments SET status = 'RESET'")));
  assert.ok(executedSqls.some((s) => s.includes('UPDATE public.users SET mfa_enabled = false, mfa_secret_encrypted = NULL, mfa_enrolled_at = NULL')));

  const revOne = await service.revokeSession(actor, targetId, { sessionId });
  assert.equal(revOne.revokedCount, 1);
  assert.ok(events.includes('invalidateSession'));

  const revAll = await service.revokeAllSessions(actor, targetId);
  assert.equal(revAll.revokedCount, 1);

  const missingUserDs = { isInitialized: true, transaction: async (cb: (tx: { query: () => Promise<unknown> }) => Promise<unknown>) => cb({ query: async () => [] }) } as unknown as DataSource;
  await assert.rejects(
    () => new SuperadminUsersDirectorySecurityRepository(missingUserDs, authCtx).revokeSessionAsync(targetId, sessionId, actor),
    (err: unknown) => err instanceof SuperadminUsersDirectoryNotFoundException,
  );
});
