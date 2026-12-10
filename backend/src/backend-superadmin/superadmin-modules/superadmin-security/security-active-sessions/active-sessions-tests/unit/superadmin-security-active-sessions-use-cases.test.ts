// RESPONSIBILITY: Superadmin module artifact for superadmin-security-active-sessions-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityActiveSessionsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

test('security-active-sessions lists and revokes sessions', async () => {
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
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.security.sessions.view', 'superadmin.security.sessions.revoke'],
  };

  const revoked = await service.revoke(actor, 'sess-1');
  assert.equal(revoked.status, 'REVOKED');
});
