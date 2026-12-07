import assert from 'node:assert/strict';
import test from 'node:test';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS } from '../../roles-permissions-constants/superadmin-users-roles-permissions-constants.ts';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '../../roles-permissions-services/superadmin-users-roles-permissions-role-create.service.ts';

test('users-roles-permissions creates role and updates matrix', () => {
  const service = new SuperadminUsersRolesPermissionsRoleCreateService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_USERS_ROLES_PERMISSIONS),
  };

  const role = service.create(actor, {
    name: 'Billing Auditor',
    description: 'Read-only access to billing and ledger reports',
  });
  assert.equal(role.roleKey, 'BILLING_AUDITOR');

  const updated = service.updatePermissions(actor, {
    roleKey: 'BILLING_AUDITOR',
    permissions: { billing: { view: true, export: true } },
  });
  assert.equal(updated.permissions.billing?.view, true);
});
