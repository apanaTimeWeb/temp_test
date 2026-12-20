import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUPERADMIN_USERS_ROLES_PERMISSIONS_API,
  SUPERADMIN_USERS_ROLES_PERMISSIONS_ROUTES,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/config/superadmin_users_roles_permissions.url_config';
import { SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.query_keys';
import {
  buildRolesQueryUrl,
  extractRolesPermissionsArray,
} from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminRolesPermissionsEnvelope';

const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_users/users_roles_permissions');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

describe('users_roles_permissions audit regressions', () => {
  it('enforces Rule 11 two-export url_config and encodes dynamic roleKey', () => {
    const urlConfigSrc = read('config/superadmin_users_roles_permissions.url_config.ts');
    const exports = urlConfigSrc.match(/^export\s+const\s+\w+/gm) ?? [];
    expect(exports).toHaveLength(2);
    expect(SUPERADMIN_USERS_ROLES_PERMISSIONS_ROUTES.SUPERADMIN_NAVIGATION_ROUTES.users_directory).toBe(
      '/superadmin/superadmin_users/users_directory',
    );
    expect(SUPERADMIN_USERS_ROLES_PERMISSIONS_API.DELETE_ROLE('role/custom')).toBe(
      '/api/v1/superadmin/users/roles-permissions/role%2Fcustom',
    );
  });

  it('removes all cross-imports, z-50 hazards, and unsafe motion', () => {
    expect(read('components/SuperadminRolesListTable.tsx')).not.toContain('SuperadminTablePagination');
    expect(read('components/SuperadminUserSecurityAccountsTable.tsx')).not.toContain('SuperadminTablePagination');
    expect(read('hooks/useSuperadminRolesPermissions.ts')).not.toContain('extractSuperadminArray');
    expect(read('hooks/useSuperadminUserAccountsSecurity.ts')).not.toContain('extractSuperadminArray');
    expect(read('loading.tsx')).not.toContain('SuperadminPageLoader');
    expect(read('components/SuperadminRoleCreateModal.tsx')).not.toContain('z-50');
    expect(read('components/SuperadminRolePermissionEditorModal.tsx')).not.toContain('z-50');
    expect(read('components/SuperadminUserSecurityAuditModal.tsx')).not.toContain('z-50');
    expect(read('components/SuperadminUsersRolesPermissionsPageClient.tsx')).not.toContain('z-50');
    expect(read('components/SuperadminRolesOverviewHeader.tsx')).toContain('motion-safe:animate-spin');
    expect(read('not-found.tsx')).toContain('motion-safe:active:scale-95');
    expect(read('not-found.tsx')).not.toMatch(/(?<!text-)text-secondary/);
  });

  it('enforces scoped query keys, 300ms debounces, retry-safe key clearing, and local envelope utils', () => {
    const scope = { tenantId: 't-1', branchId: 'b-1', userId: 'u-1' };
    expect(SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.scopedList(scope, { page: 1 })).toEqual([
      'superadmin', 'superadmin_users', 'users_roles_permissions', 't-1', 'b-1', 'u-1', 'list', { page: 1 },
    ]);
    expect(SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.scopedUsersList(scope, { page: 1 })).toEqual([
      'superadmin', 'superadmin_users', 'users_roles_permissions', 't-1', 'b-1', 'u-1', 'users', { page: 1 },
    ]);
    expect(buildRolesQueryUrl('/api/x', { search: 'admin', empty: '  ', page: 2 })).toBe('/api/x?search=admin&page=2');
    expect(extractRolesPermissionsArray({ success: true, data: { items: [{ id: '1' }] } })).toEqual([{ id: '1' }]);
    expect(read('hooks/useSuperadminRolesPermissions.ts')).toContain('300');
    expect(read('hooks/useSuperadminUserAccountsSecurity.ts')).toContain('300');
    expect(read('hooks/useSuperadminRolesMutations.ts')).toContain('clearKey(intent)');
    expect(read('hooks/useSuperadminUserSecurityMutations.ts')).toContain('clearKey(intent)');
  });

  it('strips raw .message leaks, enforces semantic tokens, and meets min-h-11 touch targets', () => {
    const rolesHook = read('hooks/useSuperadminRolesPermissions.ts');
    const secHook = read('hooks/useSuperadminUserAccountsSecurity.ts');
    const pag = read('components/SuperadminUsersRolesPagination.tsx');
    const boundary = read('components/SuperadminUsersRolesSectionBoundary.tsx');
    const pageClient = read('components/SuperadminUsersRolesPermissionsPageClient.tsx');
    const errFallback = read('components/SuperadminUsersRolesPermissionsErrorFallback.tsx');
    const notFound = read('not-found.tsx');
    const confirmHook = read('hooks/useSuperadminUsersRolesPermissionsConfirm.ts');

    expect(rolesHook).not.toContain('res.message');
    expect(rolesHook).not.toContain('rolesQuery.error.message');
    expect(rolesHook).toContain('ROLES_PERMISSIONS_LOAD_ERROR');
    expect(secHook).not.toContain('res.message');
    expect(pag).toContain('min-h-11');
    expect(boundary).toContain('min-h-11');
    expect(boundary).toContain('border-danger-border');
    expect(pageClient).toContain('min-h-11');
    expect(errFallback).toContain('border-danger-border');
    expect(errFallback).toContain('text-danger-text');
    expect(notFound).toContain('min-h-11');
    expect(notFound).toContain('border-primary-border');
    expect(confirmHook).not.toContain('ring-primary');
    expect(confirmHook).toContain('ring-focus-ring');
  });
});
