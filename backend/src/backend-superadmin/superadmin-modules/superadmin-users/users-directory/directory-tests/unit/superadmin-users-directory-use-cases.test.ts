// RESPONSIBILITY: Superadmin module artifact for superadmin-users-directory-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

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

  const wa = whatsappService.execute(actor, {
    userIds: ['usr-001', 'usr-003'],
    message: 'Security audit reminder',
  });
  assert.equal(wa.dispatchedCount, 1);
  assert.equal(wa.skippedCount, 1);

  const rag = await userService.list(actor, { format: 'rag' });
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /# Superadmin Users Directory/);
});
