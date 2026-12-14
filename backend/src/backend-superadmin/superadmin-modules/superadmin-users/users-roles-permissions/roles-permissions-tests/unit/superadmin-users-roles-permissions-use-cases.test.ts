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
import { SuperadminUsersRolesPermissionsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.repository.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: Object.values(SUPERADMIN_USERS_ROLES_PERMISSIONS),
};

test('users-roles-permissions creates role, updates matrix, emits RAG, and soft-deletes', async () => {
  const service = new SuperadminUsersRolesPermissionsRoleCreateService();
  service.seed([]);

  const role = await service.create(AUTHORIZED_ACTOR, {
    name: 'Billing Auditor',
    description: 'Read-only access to billing and ledger reports',
  });
  assert.equal(role.roleKey, 'BILLING_AUDITOR');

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
    permissions: { billing: { view: true, export: true } },
  });
  assert.equal(updated.permissions.billing?.view, true);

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

test('users-roles-permissions repository fails closed when DataSource is unavailable and not seeded', async () => {
  const repo = new SuperadminUsersRolesPermissionsWriteRepository(undefined);
  await assert.rejects(
    () => repo.findAllAsync(),
    (err: unknown) => err instanceof SuperadminUsersRolesPermissionsInternalException,
  );
  await assert.rejects(
    () => repo.findByKeyAsync('ADMIN'),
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
