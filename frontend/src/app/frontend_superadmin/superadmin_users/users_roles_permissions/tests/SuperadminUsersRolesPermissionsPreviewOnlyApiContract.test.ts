// RESPONSIBILITY: Define source-level test coverage for users roles permissions using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_users/users_roles_permissions/tests/SuperadminUsersRolesPermissionsPreviewOnlyApiContract.test.ts -> module-local assertions.
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.api';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_API } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/config/superadmin_users_roles_permissions.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_users/users_roles_permissions live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.LIST).toBe('/api/v1/superadmin/users/roles-permissions');
    expect(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.UPDATE_MATRIX).toBe('/api/v1/superadmin/users/roles-permissions/matrix');
  });
});
