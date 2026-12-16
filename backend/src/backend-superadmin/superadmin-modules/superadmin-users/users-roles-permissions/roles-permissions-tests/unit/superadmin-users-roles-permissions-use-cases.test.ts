// RESPONSIBILITY: Unit tests for superadmin-users-roles-permissions workflows and fail-closed repository behavior.

import assert from 'node:assert/strict';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_USERS_ROLES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminUsersRolesPermissionsConflictException,
  SuperadminUsersRolesPermissionsInternalException,
  SuperadminUsersRolesPermissionsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-exceptions/superadmin-users-roles-permissions-exceptions.js';
import {
  SuperadminUsersRolesPermissionsWriteRepository,
  type RoleDefinitionRecord,
  type RolesPermissionsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.repository.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: Object.values(SUPERADMIN_USERS_ROLES_PERMISSIONS),
};

function createTestRoleRepoDouble(seedRoles: RoleDefinitionRecord[] = []): RolesPermissionsRepositoryPort {
  const store = new Map<string, RoleDefinitionRecord>(seedRoles.map((r) => [r.roleKey, r]));
  return {
    async findAllAsync() {
      return Array.from(store.values());
    },
    async listPaginatedAsync(filters) {
      const all = Array.from(store.values());
      const q = filters.search?.trim().toLowerCase() ?? '';
      const filtered = all.filter((r) => {
        const matchSearch = !q || r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q);
        const matchCat = !filters.roleCategory || filters.roleCategory === 'all' || r.roleCategory === filters.roleCategory;
        return matchSearch && matchCat;
      });
      const start = (filters.page - 1) * filters.limit;
      return {
        items: filtered.slice(start, start + filters.limit),
        total: filtered.length,
        page: filters.page,
        limit: filters.limit,
        summary: {
          totalRoles: all.length,
          platformRoles: all.filter((r) => r.roleCategory === 'internal_platform').length,
          tenantRoles: all.filter((r) => r.roleCategory !== 'internal_platform').length,
        },
      };
    },
    async findByKeyAsync(roleKey) {
      return store.get(roleKey);
    },
    async saveWithAuditAsync({ record }) {
      store.set(record.roleKey, record);
      return record;
    },
    async softDeleteWithAuditAsync(roleKey) {
      return store.delete(roleKey);
    },
    async listUsersPaginatedAsync(filters) {
      return {
        items: [],
        total: 0,
        page: filters.page,
        limit: filters.limit,
        summary: { totalAccounts: 0, lockedAccounts: 0, mfaEnabledCount: 0 },
      };
    },
  };
}

test('users-roles-permissions creates role, copies base template, updates matrix, emits RAG, and soft-deletes', async () => {
  const service = new SuperadminUsersRolesPermissionsRoleCreateService(createTestRoleRepoDouble());

  const role = await service.create(AUTHORIZED_ACTOR, {
    name: 'Billing Auditor',
    roleCategory: 'tenant_library',
    scope: 'tenant_all_branches',
    description: 'Read-only access to billing and ledger reports',
  });
  assert.equal(role.roleKey, 'BILLING_AUDITOR');
  assert.equal(role.roleCategory, 'tenant_library');
  assert.equal(role.scope, 'tenant_all_branches');

  await assert.rejects(
    () =>
      service.create(AUTHORIZED_ACTOR, {
        name: 'Billing Auditor',
        description: 'Duplicate role should conflict',
      }),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsConflictException,
  );

  const updated = await service.updatePermissions(AUTHORIZED_ACTOR, {
    roleKey: 'BILLING_AUDITOR',
    permissions: { finance_billing: { view: true, export: true } },
  });
  assert.equal(updated.permissions.finance_billing?.view, true);

  const cloned = await service.create(AUTHORIZED_ACTOR, {
    name: 'Billing Auditor Clone',
    description: 'Cloned billing auditor role',
    baseRoleKey: 'BILLING_AUDITOR',
  });
  assert.equal(cloned.permissions.finance_billing?.view, true);

  const listPage = await service.list(AUTHORIZED_ACTOR, { page: 1, limit: 1 });
  assert.equal('items' in listPage, true);
  if ('items' in listPage && Array.isArray(listPage.items)) {
    assert.equal(listPage.total, 2);
    assert.equal(listPage.items.length, 1);
  }

  const rag = await service.list(AUTHORIZED_ACTOR, 'rag');
  assert.equal('chunks' in rag, true);
  if ('chunks' in rag) {
    assert.equal(rag.format, 'rag');
    assert.equal(rag.chunks[0]?.id, 'role:BILLING_AUDITOR');
  }

  const deleted = await service.deleteRole(AUTHORIZED_ACTOR, 'BILLING_AUDITOR');
  assert.equal(deleted.deleted, true);

  await assert.rejects(
    () => service.deleteRole(AUTHORIZED_ACTOR, 'BILLING_AUDITOR'),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsNotFoundException,
  );
});

test('users-roles-permissions repository fails closed when DataSource is unavailable', async () => {
  const repo = new SuperadminUsersRolesPermissionsWriteRepository(undefined);
  await assert.rejects(
    () => repo.findAllAsync(),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsInternalException,
  );
  await assert.rejects(
    () => repo.findByKeyAsync('ADMIN'),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsInternalException,
  );
  await assert.rejects(
    () => repo.listPaginatedAsync({ page: 1, limit: 10 }),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsInternalException,
  );
  await assert.rejects(
    () => repo.listUsersPaginatedAsync({ page: 1, limit: 10 }),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsInternalException,
  );
});

test('users-roles-permissions repository fails closed when PostgreSQL query throws', async () => {
  const failingDs = {
    isInitialized: true,
    query: async () => {
      throw new Error('db connection lost');
    },
  } as unknown as DataSource;
  const repo = new SuperadminUsersRolesPermissionsWriteRepository(failingDs);
  await assert.rejects(
    () => repo.findAllAsync(),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsInternalException,
  );
});
