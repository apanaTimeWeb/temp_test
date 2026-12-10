// RESPONSIBILITY: Superadmin module artifact for superadmin-users-roles-permissions-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_USERS_ROLES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

test('users-roles-permissions creates role and updates matrix', async () => {
  const service = new SuperadminUsersRolesPermissionsRoleCreateService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_USERS_ROLES_PERMISSIONS),
  };

  const role = await service.create(actor, {
    name: 'Billing Auditor',
    description: 'Read-only access to billing and ledger reports',
  });
  assert.equal(role.roleKey, 'BILLING_AUDITOR');

  const updated = await service.updatePermissions(actor, {
    roleKey: 'BILLING_AUDITOR',
    permissions: { billing: { view: true, export: true } },
  });
  assert.equal(updated.permissions.billing?.view, true);
});
