// RESPONSIBILITY: Unit tests for superadmin-users-security-accounts governance, self-action prevention, and fail-closed repository behavior.

import assert from 'node:assert/strict';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import {
  SuperadminUsersSecurityAccountsForbiddenException,
  SuperadminUsersSecurityAccountsInternalException,
  SuperadminUsersSecurityAccountsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-exceptions/superadmin-users-security-accounts-exceptions.js';
import {
  SuperadminUsersSecurityAccountsGovernanceRepository,
  type LockedAccountEntry,
  type SecurityAccountsRepositoryPort,
  type TempElevationEntry,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-repositories/superadmin-users-security-accounts-governance.repository.js';
import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

const AUTHORIZED_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.users.security_accounts.lock', 'superadmin.users.security_accounts.elevate'],
};

function createTestSecurityRepoDouble(): SecurityAccountsRepositoryPort {
  const locks = new Map<string, LockedAccountEntry>();
  const elevations = new Map<string, TempElevationEntry>();
  return {
    async saveLockAsync(entry) {
      locks.set(entry.userId, entry);
      return entry;
    },
    async saveElevationAsync(entry) {
      elevations.set(entry.userId, entry);
      return entry;
    },
    async getLockAsync(userId) {
      return locks.get(userId);
    },
    async getElevationAsync(userId) {
      return elevations.get(userId);
    },
    async triggerPasswordResetAsync(userId) {
      return {
        userId,
        email: `${userId}@example.com`,
        dispatched: true,
        message: `Password reset invitation link dispatched to ${userId}@example.com`,
      };
    },
    async resetMfaAsync(userId) {
      return { userId, mfaEnabled: false, mfaVerified: false };
    },
    async revokeSessionAsync(userId, sessionId) {
      return { userId, sessionId, revokedCount: 1 };
    },
    async revokeAllSessionsAsync(userId) {
      return { userId, revokedCount: 2 };
    },
  };
}

test('users-security-accounts locks, unlocks, resets password/MFA, revokes sessions, and grants elevation', async () => {
  const service = new SuperadminUsersSecurityAccountsGovernanceService(createTestSecurityRepoDouble());

  const locked = await service.lockAccount(AUTHORIZED_ACTOR, {
    userId: 'usr-003',
    locked: true,
    reason: 'Suspicious repeated failed logins',
  });
  assert.equal(locked.userId, 'usr-003');
  assert.equal(locked.locked, true);

  const unlocked = await service.lockAccount(AUTHORIZED_ACTOR, {
    userId: 'usr-003',
    locked: false,
  });
  assert.equal(unlocked.locked, false);

  const elevated = await service.grantTempElevation(AUTHORIZED_ACTOR, {
    userId: 'usr-002',
    elevatedRole: 'SuperAdmin',
    durationHours: 4,
    justification: 'Emergency weekend maintenance window',
  });
  assert.equal(elevated.elevatedRole, 'SuperAdmin');

  const pwdReset = await service.triggerPasswordReset(AUTHORIZED_ACTOR, { userId: 'usr-002' });
  assert.equal(pwdReset.dispatched, true);

  const mfaReset = await service.resetMfa(AUTHORIZED_ACTOR, { userId: 'usr-002' });
  assert.equal(mfaReset.mfaEnabled, false);

  const revokedSingle = await service.revokeSession(AUTHORIZED_ACTOR, { userId: 'usr-002', sessionId: 'sess-1' });
  assert.equal(revokedSingle.revokedCount, 1);

  const revokedAll = await service.revokeAllSessions(AUTHORIZED_ACTOR, { userId: 'usr-002' });
  assert.equal(revokedAll.revokedCount, 2);
});

test('users-security-accounts prevents self-lock and self-elevation', async () => {
  const service = new SuperadminUsersSecurityAccountsGovernanceService(createTestSecurityRepoDouble());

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

test('users-security-accounts repository fails closed when DataSource is unavailable', async () => {
  const repo = new SuperadminUsersSecurityAccountsGovernanceRepository(undefined);
  await assert.rejects(
    () => repo.saveLockAsync({ userId: 'u1', locked: true, reason: 'test reason', lockedAt: new Date().toISOString() }),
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
  await assert.rejects(
    () => repo.triggerPasswordResetAsync('u1', AUTHORIZED_ACTOR),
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
