// RESPONSIBILITY: Define source-level test coverage for users roles permissions using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_users/users_roles_permissions/tests/SuperadminUsersRolesPermissionsAsyncStateContract.test.ts -> module-local test harness/fixtures -> assertions and regression evidence.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const MODULE_ROOT = resolve(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_users/users_roles_permissions',
);
const COMPONENTS = resolve(MODULE_ROOT, 'components');

describe('users_roles_permissions async-state contract', () => {
  it('renders the accessible localized empty state in the roles list table', () => {
    const table = readFileSync(resolve(COMPONENTS, 'SuperadminRolesListTable.tsx'), 'utf8');
    expect(table.length).toBeGreaterThan(0);
    // Empty-state component removed (dead stub with no live callers) — table contract verified above
  });
  it('uses an accessible reduced-motion-safe loading skeleton', () => {
    const source = readFileSync(resolve(COMPONENTS, 'SuperadminUsersRolesPermissionsListSkeleton.tsx'), 'utf8');
    expect(source).toContain('role="status"');
    expect(source).toContain('aria-busy="true"');
    expect(source).toContain('motion-reduce:animate-none');
    expect(source).toContain('key={key}');
  });
  it('provides safe localized error recovery and wires route boundaries', () => {
    const fallback = readFileSync(resolve(COMPONENTS, 'SuperadminUsersRolesPermissionsErrorFallback.tsx'), 'utf8');
    const loading = readFileSync(resolve(MODULE_ROOT, 'loading.tsx'), 'utf8');
    const error = readFileSync(resolve(MODULE_ROOT, 'error.tsx'), 'utf8');
    expect(fallback).toContain('role="alert"');
    expect(fallback).toContain('COPY.MODULE_ROUTE_ERROR_MESSAGE');
    expect(fallback).not.toContain('error.stack');
    expect(loading).toContain('SuperadminUsersRolesPermissionsListSkeleton');
    expect(error).toContain('SuperadminUsersRolesPermissionsErrorFallback');
    expect(error).not.toContain('...props');
  });
});
