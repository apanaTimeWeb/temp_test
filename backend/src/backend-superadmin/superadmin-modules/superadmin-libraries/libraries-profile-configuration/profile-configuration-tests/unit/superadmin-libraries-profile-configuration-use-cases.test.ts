// RESPONSIBILITY: Behavioral unit tests for libraries-profile-configuration use-cases (Rule 101).
// FLOW: tsc + node --test -> superadmin-libraries-profile-configuration-use-cases.test.ts -> verifies DTO, auth, & RAG.

import test from 'node:test';
import assert from 'node:assert/strict';

import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import { SuperadminLibrariesProfileConfigurationAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-authorization.service.js';
import { SuperadminLibrariesProfileConfigurationLibraryProfileQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-query.service.js';
import { SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.js';
import { SuperadminLibrariesProfileConfigurationRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-repositories/superadmin-libraries-profile-configuration.repository.js';
import { PROFILE_CONFIG_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-tests/fixtures/superadmin-libraries-profile-configuration-mock-scenarios.js';

test('profile query & update services enforce DTO validation, auth, and RAG projection', async () => {
  const auth = new SuperadminLibrariesProfileConfigurationAuthorizationService();
  const actor = { actorId: 'a1', sessionId: 's1', requestId: 'r1', expiresAtMs: Date.now() + 60_000 };
  const profile = {
    id: '55555555-5555-4555-8555-555555555501',
    fullName: 'Superadmin Lead',
    email: 'lead@libraryos.example',
    phone: '+91 9876543210',
    revision: 0,
  };

  const queryService = new SuperadminLibrariesProfileConfigurationLibraryProfileQueryService(auth, {
    async findByActorId() {
      return profile;
    },
  });
  const res = await queryService.getProfileJson(actor);
  assert.equal(res.data.fullName, 'Superadmin Lead');
  assert.match(await queryService.getProfileRag(actor), /Superadmin Lead/);

  const passwordCalls: Array<{ actorId: string; idempotencyKey: string; meta?: unknown }> = [];
  const updateService = new SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService(auth, {
    async updateProfile() {
      return { ...profile, revision: 1 };
    },
    async changePassword(actorId, idempotencyKey, _currentPassword, _newPassword, meta) {
      passwordCalls.push({ actorId, idempotencyKey, meta });
    },
  });
  await assert.rejects(
    updateService.execute(actor, ' ', { fullName: 'Superadmin Lead', email: 'lead@libraryos.example', phone: '+91 9876543210' }),
    /Idempotency-Key/i,
  );
  await assert.rejects(
    updateService.execute(actor, '11111111-1111-4111-8111-111111111111', { fullName: 'A', email: 'bad', phone: 'x' }),
    /validation/i,
  );
  const updated = await updateService.execute(actor, '11111111-1111-4111-8111-111111111111', {
    fullName: 'Superadmin Lead',
    email: 'lead@libraryos.example',
    phone: '+91 9876543210',
  });
  assert.equal(updated.data.revision, 1);

  await assert.rejects(
    updateService.executePasswordChange(actor, '22222222-2222-4222-8222-222222222222', {
      currentPassword: 'SamePassword!1',
      newPassword: 'SamePassword!1',
    }),
    /differ/i,
  );
  const pwRes = await updateService.executePasswordChange(actor, '22222222-2222-4222-8222-222222222222', {
    currentPassword: 'OldPassword!1',
    newPassword: 'NewPassword!2',
  });
  assert.equal(pwRes.success, true);
  assert.equal(passwordCalls.length, 1);
  assert.equal(passwordCalls[0]?.actorId, 'a1');

  // RAG email is masked (no raw email PII leak)
  const ragText = await queryService.getProfileRag(actor);
  assert.doesNotMatch(ragText, /lead@libraryos\.example/);
  assert.match(ragText, /\*\*\*@libraryos\.example/);

  // 8-state mock catalog complete
  assert.equal(Object.keys(PROFILE_CONFIG_MOCK_SCENARIOS).length, 8);

  // Missing/zero expiry fails closed with 403
  assert.throws(
    () => auth.assertAuthorized({ actorId: 'a1', sessionId: 's1', requestId: 'r1', expiresAtMs: 0 }),
    /expired/i,
  );
});

test('profile repository maps PG 23505->409, 22P02->400, and fails closed on empty password update returning', async () => {
  const conflictRepo = new SuperadminLibrariesProfileConfigurationRepository({
    isInitialized: true,
    transaction: async () => {
      throw { code: '23505' };
    },
  } as unknown as DataSource);
  await assert.rejects(
    () => conflictRepo.updateProfile('55555555-5555-4555-8555-555555555501', 'k1', { fullName: 'Lead', email: 'a@b.com', phone: '+91 9876543210' }),
    ConflictException,
  );

  const badUuidRepo = new SuperadminLibrariesProfileConfigurationRepository({
    isInitialized: true,
    query: async () => {
      throw { code: '22P02' };
    },
  } as unknown as DataSource);
  await assert.rejects(() => badUuidRepo.findByActorId('bad'), BadRequestException);

  const { scryptSync } = await import('node:crypto');
  const salt = '0123456789abcdef';
  const hash = `${salt}:${scryptSync('OldPassword!1', salt, 64).toString('hex')}`;
  const emptyUpdateRepo = new SuperadminLibrariesProfileConfigurationRepository({
    isInitialized: true,
    transaction: async (fn: (tx: { query: (sql: string) => Promise<unknown[]> }) => Promise<unknown>) =>
      fn({
        query: async (sql: string) => {
          if (sql.includes('SELECT password_hash')) return [{ password_hash: hash, revision: 1 }];
          if (sql.includes('UPDATE public.users')) return [];
          return [];
        },
      }),
  } as unknown as DataSource);
  await assert.rejects(
    () => emptyUpdateRepo.changePassword('55555555-5555-4555-8555-555555555501', 'k2', 'OldPassword!1', 'NewPassword!2'),
    NotFoundException,
  );
});
