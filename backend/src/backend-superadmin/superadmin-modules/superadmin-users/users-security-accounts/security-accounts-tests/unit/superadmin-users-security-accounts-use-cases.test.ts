// RESPONSIBILITY: Superadmin module artifact for superadmin-users-security-accounts-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

test('users-security-accounts locks account and grants temporary elevation', async () => {
  const service = new SuperadminUsersSecurityAccountsGovernanceService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.users.security_accounts.lock', 'superadmin.users.security_accounts.elevate'],
  };

  const locked = await service.lockAccount(actor, {
    userId: 'usr-003',
    reason: 'Suspicious repeated failed logins',
  });
  assert.equal(locked.userId, 'usr-003');

  const elevated = await service.grantTempElevation(actor, {
    userId: 'usr-002',
    elevatedRole: 'SuperAdmin',
    durationHours: 4,
    justification: 'Emergency weekend maintenance window',
  });
  assert.equal(elevated.elevatedRole, 'SuperAdmin');
});
