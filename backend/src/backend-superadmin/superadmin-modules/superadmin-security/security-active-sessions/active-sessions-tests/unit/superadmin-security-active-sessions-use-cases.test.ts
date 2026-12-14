// RESPONSIBILITY: Behavioral unit tests for superadmin-security-active-sessions.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityActiveSessionsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.sessions.view', 'superadmin.security.sessions.revoke'],
} as const;

test('security-active-sessions lists and revokes seeded sessions', async () => {
  const service = new SuperadminSecurityActiveSessionsService();
  service.seed([
    {
      sessionId: 'sess-1',
      actorId: 'superadmin-1',
      ipAddress: '127.0.0.1',
      userAgent: 'Chrome',
      status: 'ACTIVE',
      createdAt: '2026-06-01T00:00:00.000Z',
    },
  ]);

  const list = await service.list(SUPERADMIN_ACTOR);
  assert.equal(list.total, 1);

  const revoked = await service.revoke(SUPERADMIN_ACTOR, 'sess-1');
  assert.equal(revoked.status, 'REVOKED');
});

test('security-active-sessions throws not-found and validation errors on invalid sessionId', async () => {
  const service = new SuperadminSecurityActiveSessionsService();
  service.seed([]);

  await assert.rejects(() => service.revoke(SUPERADMIN_ACTOR, 'missing-sess'), /was not found/i);
  await assert.rejects(() => service.revoke(SUPERADMIN_ACTOR, '   '), /non-empty string/i);
});

test('security-active-sessions fails closed when DataSource is uninitialized and repository is unseeded', async () => {
  const service = new SuperadminSecurityActiveSessionsService();
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-active-sessions rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityActiveSessionsService();
  service.seed([]);

  await assert.rejects(
    () =>
      service.list({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});
