// RESPONSIBILITY: Superadmin module artifact for superadmin-users-directory-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminUsersDirectoryInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import { SuperadminUsersDirectorySearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.repository.js';
import { createUsersDirectoryHarness } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-tests/harness/users-directory.harness.js';

test('users-directory lists, creates user, dispatches whatsapp, and emits RAG', async () => {
  const { userService, whatsappService, stubs, actor } = createUsersDirectoryHarness();

  const dir = await userService.list(actor, {});
  assert.ok('items' in dir);
  assert.equal(dir.total, 3);
  assert.equal(dir.summary.lockedCount, 1);

  const created = await userService.create(actor, {
    name: 'Neha Gupta',
    username: 'neha.gupta',
    email: 'neha@vikramshila.in',
    phone: '+919811111104',
    role: 'Admin',
    branch: 'Vikramshila South',
    twoFactor: true,
  });
  assert.equal(created.success, true);
  assert.equal(stubs.auditLog.length, 1);

  const wa = await whatsappService.execute(actor, {
    userIds: ['usr-001', 'usr-003'],
    message: 'Security audit reminder',
  });
  assert.equal(wa.dispatchedCount, 1);
  assert.equal(wa.skippedCount, 1);

  const rag = await userService.list(actor, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /# Superadmin Users Directory/);
});

test('users-directory repository fails closed when DataSource is unavailable and not seeded', async () => {
  const repo = new SuperadminUsersDirectorySearchRepository(undefined);
  await assert.rejects(
    () => repo.allAsync(),
    (err: unknown) => err instanceof SuperadminUsersDirectoryInternalException,
  );
  await assert.rejects(
    () => repo.findByIdAsync('usr-001'),
    (err: unknown) => err instanceof SuperadminUsersDirectoryInternalException,
  );
});

test('users-directory repository uses parenthesized deleted_at predicate in username/email lookup', async () => {
  const calls: Array<{ sql: string; params?: unknown[] }> = [];
  const ds = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      calls.push({ sql, params });
      return [];
    },
  } as unknown as DataSource;

  const repo = new SuperadminUsersDirectorySearchRepository(ds);
  await repo.findByUsernameOrEmailAsync('alice', 'alice@example.com');
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /WHERE deleted_at IS NULL AND \(LOWER\(username\) = LOWER\(\$1\) OR LOWER\(email\) = LOWER\(\$2\)\)/);
});

test('users-directory softDelete removes user and blocks self-deletion', async () => {
  const { userService, stubs, actor } = createUsersDirectoryHarness();
  await assert.rejects(() => userService.softDelete(actor, actor.actorId), /own active account/i);

  const deleted = await userService.softDelete(actor, 'usr-001');
  assert.equal(deleted.success, true);
  assert.equal(deleted.operation, 'delete');
  assert.equal(stubs.auditLog.at(-1)?.operation, 'IDENTITY.USER.DELETED');

  const dir = await userService.list(actor, {});
  assert.ok('items' in dir);
  assert.equal(dir.total, 2);
});

test('users-directory repository syncs Manager create, status suspension, and soft delete into public.admin_staff', async () => {
  const queries: Array<{ sql: string; params?: unknown[] }> = [];
  const libId = '11111111-1111-4111-8111-111111111111';
  const branchId = '22222222-2222-4222-8222-222222222222';
  const userId = '33333333-3333-4333-8333-333333333333';
  const actorId = '44444444-4444-4444-8444-444444444444';

  const makeTx = (existingStaff: Array<{ id: string; branch_id: string }> = []) => ({
    query: async (sql: string, params?: unknown[]) => {
      queries.push({ sql, params });
      if (sql.includes('INSERT INTO public.users')) return [{ id: userId }];
      if (sql.includes('UPDATE public.users') && sql.includes('RETURNING')) return [{ id: userId }];
      if (sql.includes('FROM public.roles')) return [{ id: 'role-manager-id' }];
      if (sql.includes('FROM public.libraries')) return [{ id: libId }];
      if (sql.includes('FROM public.role_user_assignments')) return [{ id: 'assign-1', library_id: libId }];
      if (sql.includes('FROM public.branches')) return [{ id: branchId, exact_match: true }];
      if (sql.includes('FROM public.admin_staff')) return existingStaff;
      if (sql.includes('FROM public.superadmin_users_directory_records')) {
        return [{
          id: userId,
          display_name: 'Paan Manager',
          username: 'paan.mgr',
          email: 'manager@paan.com',
          phone: '+919900001111',
          role: 'Manager',
          library_id: libId,
          branch: 'Main Branch',
          two_factor: false,
          status: 'Active',
          is_temporary_password: false,
          updated_at: '2026-12-17T00:00:00.000Z',
        }];
      }
      if (sql.includes('FROM public.users WHERE id =')) return [{ 1: 1 }];
      return [];
    },
  });

  let nextStaffResult: Array<{ id: string; branch_id: string }> = [];
  const ds = {
    isInitialized: true,
    query: makeTx().query,
    transaction: async (cb: (m: ReturnType<typeof makeTx>) => Promise<unknown>) => cb(makeTx(nextStaffResult)),
  } as unknown as DataSource;

  const repo = new SuperadminUsersDirectorySearchRepository(ds);
  const actorCtx = { actorId, roleId: 'SUPERADMIN', permissions: ['superadmin.users.directory.create'], requestId: '55555555-5555-4555-8555-555555555555' };

  await repo.saveWithAuditAsync({
    record: {
      id: userId,
      name: 'Paan Manager',
      username: 'paan.mgr',
      email: 'manager@paan.com',
      phone: '+919900001111',
      role: 'Manager',
      libraryId: libId,
      branch: 'Main Branch',
      twoFactor: false,
      status: 'Active',
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
    operation: 'CREATE_DIRECTORY_USER',
    actor: actorCtx,
    passwordHash: 'salt:hash',
  });
  assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.admin_staff')));

  queries.length = 0;
  nextStaffResult = [{ id: 'staff-1', branch_id: branchId }];
  await repo.updateByIdAsync(userId, { status: 'Suspended' }, actorCtx, 'UPDATE_DIRECTORY_USER_STATUS');
  assert.ok(queries.some((q) => q.sql.includes('UPDATE public.user_sessions') && q.sql.includes('REVOKED')));
  const staffUpdate = queries.find((q) => q.sql.includes('UPDATE public.admin_staff'));
  assert.ok(staffUpdate);
  assert.equal(staffUpdate.params?.includes('SUSPENDED'), true);

  queries.length = 0;
  await repo.softDeleteByIdAsync(userId, actorCtx);
  assert.ok(queries.some((q) => q.sql.includes('UPDATE public.admin_staff') && q.sql.includes('DEACTIVATED')));
});
