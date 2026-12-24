// RESPONSIBILITY: Behavioral unit tests for superadmin-security-login-security.

import assert from 'node:assert/strict';
import test from 'node:test';

import { HttpStatus } from '@nestjs/common';

import { SuperadminSecurityLoginSecurityNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';
import { mapLoginPolicyToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-mappers/superadmin-security-login-security-rag.mapper.js';
import { mapLoginSecurityPgError } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-helpers.js';
import {
  SuperadminSecurityLoginSecurityService,
  type LoginSecurityRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-tests/fixtures/superadmin-security-login-security-mock-scenarios.js';

import type {
  LockedAccountRecord,
  SuperadminSecurityLoginPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-types/superadmin-security-login-security-types.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.login.view', 'superadmin.security.login.update'],
} as const;

function createRepoDouble(
  initialPolicy: SuperadminSecurityLoginPolicyRecord | null = null,
  initialLocked: LockedAccountRecord[] = [],
  liveFlag = false,
): LoginSecurityRepositoryPort & { saves: number } {
  let policy = initialPolicy;
  const locked = new Map<string, LockedAccountRecord>(initialLocked.map((a) => [a.id, a]));
  const double = {
    saves: 0,
    hasLiveDatabase: () => liveFlag,
    async getPolicyAsync() {
      return policy;
    },
    async savePolicyAsync(next: SuperadminSecurityLoginPolicyRecord) {
      double.saves++;
      policy = next;
      return next;
    },
    async findLockedAccountsAsync(page: number, limit: number) {
      const items = Array.from(locked.values());
      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const offset = (page - 1) * limit;
      return {
        items: items.slice(offset, offset + limit),
        meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      };
    },
    async unlockLockedAccountAsync(id: string) {
      if (!locked.delete(id)) throw new SuperadminSecurityLoginSecurityNotFoundException();
      return { unlocked: true as const, id };
    },
    async markRecoveryLinkSentAsync(id: string) {
      const existing = locked.get(id);
      if (!existing) throw new SuperadminSecurityLoginSecurityNotFoundException();
      const recoverySentAt = new Date().toISOString();
      locked.set(id, { ...existing, recoverySentAt });
      return { sent: true as const, id, recoverySentAt };
    },
  };
  return double;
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

  await assert.rejects(() => service.listLockedAccounts(SUPERADMIN_ACTOR, { page: 10001 }), /Invalid locked accounts/i);
  await assert.rejects(() => service.listLockedAccounts(SUPERADMIN_ACTOR, { page: 1, bogus: 'x' }), /Invalid locked accounts/i);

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
    /too_big|VALIDATION_FAILED|BadRequest|<=20/i,
  );
});

test('security-login-security never auto-writes on GET when unconfigured even with live DB', async () => {
  const double = createRepoDouble(null, [], true);
  const service = new SuperadminSecurityLoginSecurityService(double);
  await assert.rejects(() => service.getPolicy(SUPERADMIN_ACTOR), /No login security policy/i);
  assert.equal(double.saves, 0);

  const unseededService = new SuperadminSecurityLoginSecurityService();
  await assert.rejects(() => unseededService.getPolicy(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-login-security rejects unauthorized actor; RAG, PG error map, and 8-state mock catalog work', async () => {
  const service = new SuperadminSecurityLoginSecurityService(createRepoDouble(null));
  await assert.rejects(
    () => service.getPolicy({ actorId: 'staff-1', roleId: 'STAFF', permissions: [] }),
    /FORBIDDEN|permission|role|superadmin/i,
  );

  const rag = mapLoginPolicyToRagMarkdown(SUPERADMIN_SECURITY_LOGIN_SECURITY_MOCK_SCENARIOS.ACTIVE.policy);
  assert.match(rag, /# Login Security Policy/);
  assert.match(rag, /MaxFailed: 5/);

  assert.equal(mapLoginSecurityPgError({ code: '23505' }, 'FALLBACK', 'msg').getStatus(), HttpStatus.CONFLICT);
  assert.equal(mapLoginSecurityPgError({ driverError: { code: '23505' } }, 'FALLBACK', 'msg').getStatus(), HttpStatus.CONFLICT);
  assert.equal(mapLoginSecurityPgError({ code: '22P02' }, 'FALLBACK', 'msg').getStatus(), HttpStatus.BAD_REQUEST);
  assert.equal(
    mapLoginSecurityPgError(new SuperadminSecurityLoginSecurityNotFoundException(), 'FALLBACK', 'msg').getStatus(),
    HttpStatus.NOT_FOUND,
  );

  assert.deepEqual(Object.keys(SUPERADMIN_SECURITY_LOGIN_SECURITY_MOCK_SCENARIOS).sort(), [
    'ACTIVE',
    'EMPTY',
    'FORBIDDEN',
    'NOT_FOUND',
    'SERVER_500',
    'TIMEOUT',
    'UNAUTHORIZED',
    'VALIDATION_ERROR',
  ]);
});
