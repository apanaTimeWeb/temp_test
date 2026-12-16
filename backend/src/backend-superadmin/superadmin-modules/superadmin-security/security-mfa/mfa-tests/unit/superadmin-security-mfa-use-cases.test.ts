// RESPONSIBILITY: Behavioral unit tests for superadmin-security-mfa.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityMfaNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';
import type {
  MfaEnrollmentRecord,
  MfaRecoveryCodesRecord,
  SuperadminSecurityMfaPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-read.repository.js';
import {
  SuperadminSecurityMfaService,
  type MfaRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.mfa.view', 'superadmin.security.mfa.update'],
} as const;

function createRepoDouble(
  initialPolicy: SuperadminSecurityMfaPolicyRecord | null = null,
  initialEnrollments: MfaEnrollmentRecord[] = [],
): MfaRepositoryPort {
  let policy = initialPolicy;
  let recovery: MfaRecoveryCodesRecord | null = null;
  const enrollments = new Map<string, MfaEnrollmentRecord>(initialEnrollments.map((e) => [e.id, e]));
  return {
    hasLiveDatabase: () => false,
    async getPolicyAsync() {
      return policy;
    },
    async savePolicyAsync(next) {
      policy = next;
      return next;
    },
    async getRecoveryCodesAsync() {
      return recovery;
    },
    async saveRecoveryCodesAsync(next) {
      recovery = next;
      return next;
    },
    async findEnrollmentsAsync(query) {
      const filtered = Array.from(enrollments.values()).filter((e) => {
        if (query.role !== 'All' && e.role !== query.role) return false;
        if (query.search) {
          const s = query.search.toLowerCase();
          return e.name.toLowerCase().includes(s) || e.email.toLowerCase().includes(s);
        }
        return true;
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      const offset = (query.page - 1) * query.limit;
      return {
        items: filtered.slice(offset, offset + query.limit),
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages,
          hasNextPage: query.page < totalPages,
          hasPrevPage: query.page > 1,
        },
      };
    },
    async recordTestAuthAsync(id) {
      const existing = enrollments.get(id);
      if (!existing) throw new SuperadminSecurityMfaNotFoundException();
      const lastVerified = new Date().toISOString();
      enrollments.set(id, { ...existing, lastVerified });
      return { challenged: true as const, id, lastVerified, email: existing.email };
    },
  };
}

test('security-mfa updates, retrieves policy, regenerates recovery codes, and manages enrollments', async () => {
  const service = new SuperadminSecurityMfaService(
    createRepoDouble(null, [
      {
        id: 'enr-1',
        name: 'Root Admin',
        email: 'root@libraryos.test',
        role: 'SuperAdmin',
        mfaEnabled: true,
        method: 'TOTP',
        enrolledAt: '2026-12-01',
        lastVerified: '2026-12-15',
        status: 'Enforced',
      },
    ]),
  );

  const updated = await service.updatePolicy(SUPERADMIN_ACTOR, {
    enabled: true,
    enforcedForSuperadmin: true,
    enforcedForLibraryAdmin: true,
    stepUpAuth: false,
    allowedMethods: ['TOTP', 'WEBAUTHN'],
    graceLogins: 0,
  });
  assert.equal(updated.enforcedForLibraryAdmin, true);
  assert.equal(updated.stepUpAuth, false);

  const fetched = await service.getPolicy(SUPERADMIN_ACTOR);
  assert.deepEqual(fetched.allowedMethods, ['TOTP', 'WEBAUTHN']);

  const codes = await service.regenerateRecoveryCodes(SUPERADMIN_ACTOR);
  assert.equal(codes.codes.length, 10);
  const storedCodes = await service.getRecoveryCodes(SUPERADMIN_ACTOR);
  assert.equal(storedCodes.codes.length, 10);

  const enrollments = await service.listEnrollments(SUPERADMIN_ACTOR, { role: 'SuperAdmin' });
  assert.equal(enrollments.total, 1);

  const challenge = await service.dispatchTestAuth(SUPERADMIN_ACTOR, 'enr-1');
  assert.equal(challenge.challenged, true);

  await assert.rejects(
    () =>
      service.updatePolicy(SUPERADMIN_ACTOR, {
        enforcedForSuperadmin: true,
        enforcedForLibraryAdmin: false,
        allowedMethods: [],
        graceLogins: 10,
      }),
    /too_small|too_big|VALIDATION_FAILED/i,
  );
});

test('security-mfa throws not-found when no policy exists and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSecurityMfaService(createRepoDouble(null));
  await assert.rejects(() => emptyService.getPolicy(SUPERADMIN_ACTOR), /No MFA policy/i);

  const unseededService = new SuperadminSecurityMfaService();
  await assert.rejects(() => unseededService.getPolicy(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-mfa rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityMfaService(createRepoDouble(null));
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
