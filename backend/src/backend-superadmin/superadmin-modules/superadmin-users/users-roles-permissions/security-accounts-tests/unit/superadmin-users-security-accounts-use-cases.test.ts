// RESPONSIBILITY: Unit tests for superadmin-users-security-accounts governance, self-action prevention, and fail-closed repository behavior.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminUsersSecurityAccountsForbiddenException,
  SuperadminUsersSecurityAccountsInternalException,
  SuperadminUsersSecurityAccountsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-exceptions/superadmin-users-security-accounts-exceptions.js';
import { SuperadminUsersSecurityAccountsGovernanceRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-repositories/superadmin-users-security-accounts-governance.repository.js';
import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.users.security_accounts.lock', 'superadmin.users.security_accounts.elevate'],
};

test('users-security-accounts locks account and grants temporary elevation', async () => {
  const service = new SuperadminUsersSecurityAccountsGovernanceService();
  service.seed();

  const locked = await service.lockAccount(AUTHORIZED_ACTOR, {
    userId: 'usr-003',
    reason: 'Suspicious repeated failed logins',
  });
  assert.equal(locked.userId, 'usr-003');

  const elevated = await service.grantTempElevation(AUTHORIZED_ACTOR, {
    userId: 'usr-002',
    elevatedRole: 'SuperAdmin',
    durationHours: 4,
    justification: 'Emergency weekend maintenance window',
  });
  assert.equal(elevated.elevatedRole, 'SuperAdmin');
});

test('users-security-accounts prevents self-lock and self-elevation', async () => {
  const service = new SuperadminUsersSecurityAccountsGovernanceService();
  service.seed();

  await assert.rejects(
    () =>
      service.lockAccount(AUTHORIZED_ACTOR, {
        userId: 'superadmin-1',
        reason: 'Attempted self lock',
      }),
    (err: unknown) => err instanceof SuperadminUsersSecurityAccountsValidationException,
  );

  await assert.rejects(
    () =>
      service.grantTempElevation(AUTHORIZED_ACTOR, {
        userId: 'superadmin-1',
        elevatedRole: 'SuperAdmin',
        durationHours: 1,
        justification: 'Attempted self elevation',
      }),
    (err: unknown) => err instanceof SuperadminUsersSecurityAccountsForbiddenException,
  );
});

test('users-security-accounts repository fails closed when DataSource is unavailable and not seeded', async () => {
  const repo = new SuperadminUsersSecurityAccountsGovernanceRepository(undefined);
  await assert.rejects(
    () => repo.saveLockAsync({ userId: 'u1', reason: 'test', lockedAt: new Date().toISOString() }),
    (err: unknown) => err instanceof SuperadminUsersSecurityAccountsInternalException,
  );
  await assert.rejects(
    () => repo.saveElevationAsync({ userId: 'u1', elevatedRole: 'Admin', expiresAt: new Date().toISOString(), justification: 'test' }),
    (err: unknown) => err instanceof SuperadminUsersSecurityAccountsInternalException,
  );
  await assert.rejects(
    () => repo.getLockAsync('u1'),
    (err: unknown) => err instanceof SuperadminUsersSecurityAccountsInternalException,
  );
});

test('users-security-accounts repository fails closed when PostgreSQL query throws', async () => {
  const failingDs = {
    isInitialized: true,
    query: async () => {
      throw new Error('PG error');
    },
  } as unknown as DataSource;
  const repo = new SuperadminUsersSecurityAccountsGovernanceRepository(failingDs);
  await assert.rejects(
    () => repo.getElevationAsync('u1'),
    (err: unknown) => err instanceof SuperadminUsersSecurityAccountsInternalException,
  );
});
