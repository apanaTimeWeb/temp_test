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
