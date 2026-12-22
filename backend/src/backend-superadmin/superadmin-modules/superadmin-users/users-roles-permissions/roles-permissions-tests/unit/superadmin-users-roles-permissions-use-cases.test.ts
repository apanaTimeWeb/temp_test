// RESPONSIBILITY: Expanded unit tests for superadmin-users-roles-permissions (CRUD, soft-delete resurrection guard, LIKE escaping, Rule 50 events, post-commit cache invalidation, DTO validation, no SQL leaks).

import assert from 'node:assert/strict';
import 'reflect-metadata';
import test from 'node:test';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import type { DataSource } from 'typeorm';

import type { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import {
  SUPERADMIN_USERS_ROLES_EVENTS,
  SUPERADMIN_USERS_ROLES_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminAccountTempElevationRequestDto,
  SuperadminUsersRoleCreateRequestDto,
  SuperadminUsersRolesListQueryDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-dto/superadmin-users-roles-permissions-role-create-request.dto.js';
import {
  SuperadminUsersRolesPermissionsConflictException,
  SuperadminUsersRolesPermissionsForbiddenException,
  SuperadminUsersRolesPermissionsInternalException,
  SuperadminUsersRolesPermissionsNotFoundException,
  SuperadminUsersRolesPermissionsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-exceptions/superadmin-users-roles-permissions-exceptions.js';
import {
  escapeRolesLikePattern,
  mapRolesPgError,
  normalizeRolesAuditMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.helpers.js';
import {
  SuperadminUsersRolesPermissionsWriteRepository,
  type RoleDefinitionRecord,
  type RolesPermissionsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.repository.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

const AUTHORIZED_ACTOR = { actorId: 'superadmin-1', roleId: 'SUPERADMIN', permissions: Object.values(SUPERADMIN_USERS_ROLES_PERMISSIONS) };

function createTestRoleRepoDouble(seedRoles: RoleDefinitionRecord[] = []): RolesPermissionsRepositoryPort {
  const store = new Map<string, RoleDefinitionRecord>(seedRoles.map((r) => [r.roleKey, r]));
  return {
    async findAllAsync() { return Array.from(store.values()); },
    async listPaginatedAsync(filters) {
      const all = Array.from(store.values());
      const q = filters.search?.trim().toLowerCase() ?? '';
      const filtered = all.filter((r) => (!q || r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)) && (!filters.roleCategory || filters.roleCategory === 'all' || r.roleCategory === filters.roleCategory));
      const start = (filters.page - 1) * filters.limit;
      return {
        items: filtered.slice(start, start + filters.limit), total: filtered.length, page: filters.page, limit: filters.limit,
        summary: { totalRoles: all.length, platformRoles: all.filter((r) => r.roleCategory === 'internal_platform').length, tenantRoles: all.filter((r) => r.roleCategory !== 'internal_platform').length },
      };
    },
    async findByKeyAsync(roleKey) { return store.get(roleKey); },
    async saveWithAuditAsync({ record }) { store.set(record.roleKey, record); return record; },
    async softDeleteWithAuditAsync(roleKey) { return store.delete(roleKey); },
    async listUsersPaginatedAsync(filters) { return { items: [], total: 0, page: filters.page, limit: filters.limit, summary: { totalAccounts: 0, lockedAccounts: 0, mfaEnabledCount: 0 } }; },
  };
}

test('users-roles-permissions creates role, copies base template, updates matrix, emits sanitized RAG, and soft-deletes', async () => {
  const service = new SuperadminUsersRolesPermissionsRoleCreateService(createTestRoleRepoDouble());
  const role = await service.create(AUTHORIZED_ACTOR, { name: 'Billing Auditor', roleCategory: 'tenant_library', scope: 'tenant_all_branches', description: 'Read-only\n| access to billing' });
  assert.equal(role.roleKey, 'BILLING_AUDITOR');
  await assert.rejects(() => service.create(AUTHORIZED_ACTOR, { name: 'Billing Auditor', description: 'Duplicate role should conflict' }), (err: unknown) => err instanceof SuperadminUsersRolesPermissionsConflictException);
  const updated = await service.updatePermissions(AUTHORIZED_ACTOR, { roleKey: 'BILLING_AUDITOR', permissions: { finance_billing: { view: true, export: true } } });
  assert.equal(updated.permissions.finance_billing?.view, true);
  const cloned = await service.create(AUTHORIZED_ACTOR, { name: 'Billing Auditor Clone', description: 'Cloned billing auditor role', baseRoleKey: 'BILLING_AUDITOR' });
  assert.equal(cloned.permissions.finance_billing?.view, true);
  const rag = await service.list(AUTHORIZED_ACTOR, 'rag');
  assert.ok('chunks' in rag && Array.isArray(rag.chunks) && !rag.chunks[0]?.text.includes('\n'));
  assert.equal((await service.deleteRole(AUTHORIZED_ACTOR, 'BILLING_AUDITOR')).deleted, true);
  await assert.rejects(() => service.deleteRole(AUTHORIZED_ACTOR, 'BILLING_AUDITOR'), (err: unknown) => err instanceof SuperadminUsersRolesPermissionsNotFoundException);
});

test('users-roles-permissions repository fails closed, hides SQL errors, and escapes LIKE', async () => {
  const repo = new SuperadminUsersRolesPermissionsWriteRepository(undefined);
  await assert.rejects(() => repo.findAllAsync(), (err: unknown) => err instanceof SuperadminUsersRolesPermissionsInternalException);
  await assert.rejects(() => repo.listPaginatedAsync({ page: 1, limit: 10 }), (err: unknown) => err instanceof SuperadminUsersRolesPermissionsInternalException);

  const failingDs = { isInitialized: true, query: async () => { throw new Error('secret_roles_error'); } } as unknown as DataSource;
  await assert.rejects(
    () => new SuperadminUsersRolesPermissionsWriteRepository(failingDs).findAllAsync(),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsInternalException && err.message === 'USERS.ROLES.QUERY_FAILED',
  );
  assert.equal(escapeRolesLikePattern('50%_\\x'), '50\\%\\_\\\\x');
  assert.throws(() => normalizeRolesAuditMeta({ actorId: 'a', roleId: ' ', permissions: [] }), (err: unknown) => err instanceof SuperadminUsersRolesPermissionsForbiddenException);
  assert.throws(() => mapRolesPgError({ code: '22P02' }, 'USERS.ROLES.QUERY_FAILED'), (err: unknown) => err instanceof SuperadminUsersRolesPermissionsValidationException);
  assert.throws(() => mapRolesPgError({ code: '23505' }, 'USERS.ROLES.PERSIST_FAILED'), (err: unknown) => err instanceof SuperadminUsersRolesPermissionsConflictException);
});

test('users-roles-permissions blocks soft-delete resurrection, emits Rule 50 events, and invalidates cache post-commit', async () => {
  const queries: Array<{ sql: string; params?: unknown[] }> = [];
  const createDs = {
    isInitialized: true,
    transaction: async (cb: (tx: { query: (sql: string, params?: unknown[]) => Promise<unknown> }) => Promise<unknown>) =>
      cb({ query: async (sql: string, params?: unknown[]) => { queries.push({ sql, params }); if (sql.includes('INSERT INTO public.superadmin_users_roles_records')) return [{ role_key: 'OPS' }]; return []; } }),
  } as unknown as DataSource;
  const repo = new SuperadminUsersRolesPermissionsWriteRepository(createDs);
  await repo.saveWithAuditAsync({
    record: { roleKey: 'OPS', name: 'Ops', roleCategory: 'custom_staff', scope: 'single_branch', description: 'Operations role', userCount: 0, isSystemRole: false, temporaryExpiryAllowed: true, permissions: {}, updatedAt: '2026-12-20' },
    actor: AUTHORIZED_ACTOR, operation: 'ROLE_CREATED',
  });
  assert.ok(queries.some((q) => q.sql.includes('outbox_events') && q.params?.[2] === SUPERADMIN_USERS_ROLES_EVENTS.CREATED));

  const emptyDs = { isInitialized: true, transaction: async (cb: (tx: { query: () => Promise<unknown> }) => Promise<unknown>) => cb({ query: async () => [] }) } as unknown as DataSource;
  await assert.rejects(
    () => new SuperadminUsersRolesPermissionsWriteRepository(emptyDs).saveWithAuditAsync({
      record: { roleKey: 'GHOST', name: 'Ghost', roleCategory: 'custom_staff', scope: 'single_branch', description: 'Ghost role', userCount: 0, isSystemRole: false, temporaryExpiryAllowed: true, permissions: {}, updatedAt: '2026-12-20' },
      actor: AUTHORIZED_ACTOR, operation: 'ROLE_PERMISSIONS_UPDATED',
    }),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsNotFoundException,
  );

  const events: string[] = [];
  const delDs = {
    isInitialized: true,
    transaction: async (cb: (tx: { query: (sql: string) => Promise<unknown> }) => Promise<unknown>) => {
      const res = await cb({ query: async (sql: string) => (sql.includes('UPDATE public.superadmin_users_roles_records') ? [{ role_key: 'OPS' }] : []) });
      events.push('tx:committed'); return res;
    },
  } as unknown as DataSource;
  const authCtx = { invalidateAllPermissions: async () => { events.push('cache:invalidated'); } } as unknown as CoreAuthorizationContextService;
  await new SuperadminUsersRolesPermissionsWriteRepository(delDs, authCtx).softDeleteWithAuditAsync('OPS', AUTHORIZED_ACTOR);
  assert.deepEqual(events, ['tx:committed', 'cache:invalidated']);

  assert.ok(validateSync(plainToInstance(SuperadminUsersRolesListQueryDto, { page: 10001, limit: 201 })).length >= 2);
  assert.ok(validateSync(plainToInstance(SuperadminUsersRoleCreateRequestDto, { name: 'a', description: 'b' })).length >= 2);
  assert.ok(validateSync(plainToInstance(SuperadminAccountTempElevationRequestDto, { userId: '', elevatedRole: '', durationHours: 200, justification: 'no' })).length >= 4);
});
