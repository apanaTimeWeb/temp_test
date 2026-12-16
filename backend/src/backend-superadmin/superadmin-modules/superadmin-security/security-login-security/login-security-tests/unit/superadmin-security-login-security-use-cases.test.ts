// RESPONSIBILITY: Behavioral unit tests for superadmin-security-login-security.

import assert from 'node:assert/strict';
import test from 'node:test';

import type {
  LockedAccountRecord,
  SuperadminSecurityLoginPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-read.repository.js';
import { SuperadminSecurityLoginSecurityNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';
import {
  SuperadminSecurityLoginSecurityService,
  type LoginSecurityRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.login.view', 'superadmin.security.login.update'],
} as const;

function createRepoDouble(
  initialPolicy: SuperadminSecurityLoginPolicyRecord | null = null,
  initialLocked: LockedAccountRecord[] = [],
): LoginSecurityRepositoryPort {
  let policy = initialPolicy;
  const locked = new Map<string, LockedAccountRecord>(initialLocked.map((a) => [a.id, a]));
  return {
    hasLiveDatabase: () => false,
    async getPolicyAsync() {
      return policy;
    },
    async savePolicyAsync(next) {
      policy = next;
      return next;
    },
    async findLockedAccountsAsync(page, limit) {
      const items = Array.from(locked.values());
      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const offset = (page - 1) * limit;
      return {
        items: items.slice(offset, offset + limit),
        meta: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    },
    async unlockLockedAccountAsync(id) {
      if (!locked.delete(id)) {
        throw new SuperadminSecurityLoginSecurityNotFoundException();
      }
      return { unlocked: true as const, id };
    },
    async markRecoveryLinkSentAsync(id) {
      const existing = locked.get(id);
      if (!existing) {
        throw new SuperadminSecurityLoginSecurityNotFoundException();
      }
      const recoverySentAt = new Date().toISOString();
      locked.set(id, { ...existing, recoverySentAt });
      return { sent: true as const, id, recoverySentAt };
    },
  };
}

test('security-login-security validates, updates, retrieves policy and manages locked accounts', async () => {
  const service = new SuperadminSecurityLoginSecurityService(
    createRepoDouble(null, [
      {
        id: 'lock-1',
        email: 'admin@library.test',
        role: 'TENANT_ADMIN',
        failedCount: 6,
        lockedAt: '2026-12-16T00:00:00.000Z',
        ip: '10.10.1.5',
        reason: 'Exceeded maxFailed attempts',
      },
    ]),
  );

  const updated = await service.updatePolicy(SUPERADMIN_ACTOR, {
    maxFailed: 3,
    lockDuration: 60,
    sessionTimeout: 240,
    forceLogout: true,
    progressiveDelay: true,
    ipAutoQuarantine: false,
    captchaTrigger: true,
    singleConcurrentSession: true,
    inviteExpiryHours: 48,
    resetTokenExpiryMins: 30,
    suspiciousTravelAlert: false,
  });
  assert.equal(updated.maxFailed, 3);
  assert.equal(updated.inviteExpiryHours, 48);
  assert.equal(updated.ipAutoQuarantine, false);

  const fetched = await service.getPolicy(SUPERADMIN_ACTOR);
  assert.equal(fetched.maxFailed, 3);
  assert.equal(fetched.sessionTimeout, 240);
  assert.equal(fetched.resetTokenExpiryMins, 30);

  const lockedList = await service.listLockedAccounts(SUPERADMIN_ACTOR, { page: 1, limit: 10 });
  assert.equal(lockedList.total, 1);

  const recovery = await service.sendRecoveryLink(SUPERADMIN_ACTOR, 'lock-1');
  assert.equal(recovery.sent, true);

  const unlocked = await service.unlockAccount(SUPERADMIN_ACTOR, 'lock-1');
  assert.equal(unlocked.unlocked, true);
  assert.equal((await service.listLockedAccounts(SUPERADMIN_ACTOR)).total, 0);

  await assert.rejects(
    () =>
      service.updatePolicy(SUPERADMIN_ACTOR, {
        maxFailed: 25,
        lockDuration: 60,
        sessionTimeout: 240,
        forceLogout: true,
      }),
    /too_big|VALIDATION_FAILED|BadRequest/i,
  );
});

test('security-login-security throws not-found when no policy is configured and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSecurityLoginSecurityService(createRepoDouble(null));
  await assert.rejects(() => emptyService.getPolicy(SUPERADMIN_ACTOR), /No login security policy/i);

  const unseededService = new SuperadminSecurityLoginSecurityService();
  await assert.rejects(() => unseededService.getPolicy(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-login-security rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityLoginSecurityService(createRepoDouble(null));
  await assert.rejects(
    () =>
      service.getPolicy({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});
