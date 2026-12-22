// RESPONSIBILITY: Expanded unit tests for superadmin-users-security-accounts governance, Rule 50 events, post-commit cache invalidation, and safe error mapping.

import assert from 'node:assert/strict';
import test from 'node:test';
import type { DataSource } from 'typeorm';

import type { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SUPERADMIN_USERS_SECURITY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminUsersSecurityAccountsForbiddenException,
  SuperadminUsersSecurityAccountsInternalException,
  SuperadminUsersSecurityAccountsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-exceptions/superadmin-users-security-accounts-exceptions.js';
import {
  mapSecurityPgError,
  normalizeSecurityAuditMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-repositories/superadmin-users-security-accounts-governance.helpers.js';
import {
  SuperadminUsersSecurityAccountsGovernanceRepository,
  type LockedAccountEntry,
  type SecurityAccountsRepositoryPort,
  type TempElevationEntry,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-repositories/superadmin-users-security-accounts-governance.repository.js';
import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

const AUTHORIZED_ACTOR = { actorId: 'superadmin-1', roleId: 'SUPERADMIN', permissions: ['superadmin.users.security_accounts.lock', 'superadmin.users.security_accounts.elevate'] };

function createTestSecurityRepoDouble(): SecurityAccountsRepositoryPort {
  const locks = new Map<string, LockedAccountEntry>();
  const elevations = new Map<string, TempElevationEntry>();
  return {
    async saveLockAsync(entry) { locks.set(entry.userId, entry); return entry; },
    async saveElevationAsync(entry) { elevations.set(entry.userId, entry); return entry; },
    async getLockAsync(userId) { return locks.get(userId); },
    async getElevationAsync(userId) { return elevations.get(userId); },
    async triggerPasswordResetAsync(userId) { return { userId, email: `${userId}@example.com`, dispatched: true, message: `Password reset invitation link dispatched to ${userId}@example.com` }; },
    async resetMfaAsync(userId) { return { userId, mfaEnabled: false, mfaVerified: false }; },
    async revokeSessionAsync(userId, sessionId) { return { userId, sessionId, revokedCount: 1 }; },
    async revokeAllSessionsAsync(userId) { return { userId, revokedCount: 2 }; },
  };
}

test('users-security-accounts locks, unlocks, resets password/MFA, revokes sessions, and grants elevation', async () => {
  const service = new SuperadminUsersSecurityAccountsGovernanceService(createTestSecurityRepoDouble());
  assert.equal((await service.lockAccount(AUTHORIZED_ACTOR, { userId: 'usr-003', locked: true, reason: 'Suspicious repeated failed logins' })).locked, true);
  assert.equal((await service.lockAccount(AUTHORIZED_ACTOR, { userId: 'usr-003', locked: false })).locked, false);
  assert.equal((await service.grantTempElevation(AUTHORIZED_ACTOR, { userId: 'usr-002', elevatedRole: 'SuperAdmin', durationHours: 4, justification: 'Emergency weekend maintenance window' })).elevatedRole, 'SuperAdmin');
  assert.equal((await service.triggerPasswordReset(AUTHORIZED_ACTOR, { userId: 'usr-002' })).dispatched, true);
  assert.equal((await service.resetMfa(AUTHORIZED_ACTOR, { userId: 'usr-002' })).mfaEnabled, false);
  assert.equal((await service.revokeSession(AUTHORIZED_ACTOR, { userId: 'usr-002', sessionId: 'sess-1' })).revokedCount, 1);
  assert.equal((await service.revokeAllSessions(AUTHORIZED_ACTOR, { userId: 'usr-002' })).revokedCount, 2);
});

test('users-security-accounts prevents self-lock/self-elevation & hides raw Zod/SQL errors', async () => {
  const service = new SuperadminUsersSecurityAccountsGovernanceService(createTestSecurityRepoDouble());
  await assert.rejects(() => service.lockAccount(AUTHORIZED_ACTOR, { userId: 'superadmin-1', reason: 'Attempted self lock' }), (err: unknown) => err instanceof SuperadminUsersSecurityAccountsValidationException);
  await assert.rejects(() => service.grantTempElevation(AUTHORIZED_ACTOR, { userId: 'superadmin-1', elevatedRole: 'SuperAdmin', durationHours: 1, justification: 'Attempted self elevation' }), (err: unknown) => err instanceof SuperadminUsersSecurityAccountsForbiddenException);
  await assert.rejects(() => service.revokeSession(AUTHORIZED_ACTOR, { userId: '', sessionId: '' }), (err: unknown) => err instanceof SuperadminUsersSecurityAccountsValidationException && !err.message.includes('{'));

  const repo = new SuperadminUsersSecurityAccountsGovernanceRepository(undefined);
  await assert.rejects(() => repo.getLockAsync('u1'), (err: unknown) => err instanceof SuperadminUsersSecurityAccountsInternalException);
  const failingDs = { isInitialized: true, query: async () => { throw new Error('secret_security_pg_err'); } } as unknown as DataSource;
  await assert.rejects(
    () => new SuperadminUsersSecurityAccountsGovernanceRepository(failingDs).getElevationAsync('u1'),
    (err: unknown) => err instanceof SuperadminUsersSecurityAccountsInternalException && err.message === 'USERS.SECURITY_ACCOUNTS.QUERY_FAILED',
  );
  assert.throws(() => normalizeSecurityAuditMeta({ actorId: 'a', roleId: ' ', permissions: [] }), (err: unknown) => err instanceof SuperadminUsersSecurityAccountsForbiddenException);
  assert.throws(() => mapSecurityPgError({ code: '22P02' }, 'USERS.SECURITY_ACCOUNTS.QUERY_FAILED'), (err: unknown) => err instanceof SuperadminUsersSecurityAccountsValidationException);
});

test('users-security-accounts revokes session with Rule 50 event and post-commit cache invalidation', async () => {
  const events: string[] = [];
  const emitted: unknown[] = [];
  const ds = {
    isInitialized: true,
    transaction: async (cb: (tx: { query: (sql: string, params?: unknown[]) => Promise<unknown> }) => Promise<unknown>) => {
      const res = await cb({
        query: async (sql: string, params?: unknown[]) => {
          if (sql.includes('outbox_events')) emitted.push(params?.[2]);
          if (sql.includes('UPDATE public.user_sessions')) return [{ id: '44444444-4444-4444-8444-444444444444' }];
          return [];
        },
      });
      events.push('tx:committed'); return res;
    },
  } as unknown as DataSource;
  const authCtx = {
    invalidateSession: async () => { events.push('cache:session'); },
    invalidateUser: async () => { events.push('cache:user'); },
  } as unknown as CoreAuthorizationContextService;
  const repo = new SuperadminUsersSecurityAccountsGovernanceRepository(ds, authCtx);
  await repo.revokeSessionAsync('33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444', AUTHORIZED_ACTOR);
  await repo.revokeAllSessionsAsync('33333333-3333-4333-8333-333333333333', AUTHORIZED_ACTOR);
  assert.deepEqual(events, ['tx:committed', 'cache:session', 'tx:committed', 'cache:user']);
  assert.deepEqual(emitted, [SUPERADMIN_USERS_SECURITY_EVENTS.SESSION_REVOKED, SUPERADMIN_USERS_SECURITY_EVENTS.ALL_SESSIONS_REVOKED]);
});
