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
import {
  readOwnAvatar,
  removeOwnAvatar,
  saveOwnAvatar,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-repositories/superadmin-libraries-profile-configuration-avatar.helper.js';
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
  const revokedCalls: Array<{ actorId: string; sessionId: string }> = [];
  const updateService = new SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService(auth, {
    async updateProfile() {
      return { ...profile, revision: 1 };
    },
    async changePassword(actorId, idempotencyKey, _currentPassword, _newPassword, meta) {
      passwordCalls.push({ actorId, idempotencyKey, meta });
    },
    async revokeOwnSession(actorId, sessionId) {
      revokedCalls.push({ actorId, sessionId });
    },
  });
  await assert.rejects(
    updateService.execute(actor, ' ', { fullName: 'Superadmin Lead', email: 'lead@libraryos.example', phone: '+91 9876543210' }),
    /Idempotency-Key/i,
  );
  await assert.rejects(
    updateService.execute(actor, '11111111-1111-4111-8111-111111111111', { fullName: 'A', email: 'bad', phone: 'x' }),
    /validation.*fullName|email/i,
  );
  const updatedNoPhone = await updateService.execute(actor, '11111111-1111-4111-8111-111111111111', {
    fullName: 'Superadmin Lead',
    email: 'lead@libraryos.example',
    phone: '',
  });
  assert.equal(updatedNoPhone.data.revision, 1);
  const updated = await updateService.execute(actor, '11111111-1111-4111-8111-111111111111', {
    fullName: 'Superadmin Lead',
    email: 'lead@libraryos.example',
    phone: '+91 9876543210',
  });
  assert.equal(updated.data.revision, 1);

  await assert.rejects(
    updateService.executePasswordChange(actor, '22222222-2222-4222-8222-222222222222', {
      currentPassword: 'OldPassword!1',
      newPassword: 'onlyletters',
    }),
    /number|symbol/i,
  );
  await assert.rejects(
    updateService.executePasswordChange(actor, '22222222-2222-4222-8222-222222222222', {
      currentPassword: 'OldPassword!1',
      newPassword: 'letters1234',
    }),
    /number|symbol/i,
  );
  await assert.rejects(
    updateService.executePasswordChange(actor, '22222222-2222-4222-8222-222222222222', {
      currentPassword: 'SamePassword!1',
      newPassword: 'SamePassword!1',
    }),
    /differ/i,
  );
  await assert.rejects(
    updateService.executePasswordChange(actor, '22222222-2222-4222-8222-222222222222', {
      currentPassword: 'OldPassword!1',
      newPassword: 'NewPassword!2',
      role: 'SUPERADMIN',
    }),
    /validation.*unrecognized/i,
  );
  const pwRes = await updateService.executePasswordChange(actor, '22222222-2222-4222-8222-222222222222', {
    currentPassword: 'OldPassword!1',
    newPassword: 'NewPassword!2',
  });
  assert.equal(pwRes.success, true);
  assert.equal(passwordCalls.length, 1);
  assert.equal(passwordCalls[0]?.actorId, 'a1');

  const revRes = await updateService.executeRevokeSession(actor, '33333333-3333-4333-8333-333333333333');
  assert.equal(revRes.success, true);
  assert.deepEqual(revokedCalls, [{ actorId: 'a1', sessionId: '33333333-3333-4333-8333-333333333333' }]);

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

  // Password change revokes other active sessions and invalidates session cache post-commit
  const invalidated: Array<[string, string]> = [];
  let sawRevokeUpdate = false;
  const revokeOnPwdRepo = new SuperadminLibrariesProfileConfigurationRepository(
    {
      isInitialized: true,
      transaction: async (fn: (tx: { query: (sql: string, params?: unknown[]) => Promise<unknown> }) => Promise<unknown>) =>
        fn({
          query: async (sql: string) => {
            if (sql.includes('SELECT password_hash')) return [{ password_hash: hash, revision: 1 }];
            if (sql.includes('UPDATE public.users')) return [[{ revision: 2 }], 1];
            if (sql.includes('UPDATE public.user_sessions')) {
              sawRevokeUpdate = true;
              return [[{ id: '66666666-6666-4666-8666-666666666602' }], 1];
            }
            return [];
          },
        }),
    } as unknown as DataSource,
    { invalidateSession: async (uid: string, sid: string) => { invalidated.push([uid, sid]); } } as never,
  );
  await revokeOnPwdRepo.changePassword('55555555-5555-4555-8555-555555555501', 'k3', 'OldPassword!1', 'NewPassword!2', {
    sessionId: '66666666-6666-4666-8666-666666666601',
  });
  assert.equal(sawRevokeUpdate, true);
  assert.deepEqual(invalidated, [['55555555-5555-4555-8555-555555555501', '66666666-6666-4666-8666-666666666602']]);

  // Revoking own current session fails with 409 Conflict; bad UUID fails with 400
  await assert.rejects(
    () => revokeOnPwdRepo.revokeOwnSession('55555555-5555-4555-8555-555555555501', 'not-a-uuid'),
    BadRequestException,
  );
  await assert.rejects(
    () =>
      revokeOnPwdRepo.revokeOwnSession(
        '55555555-5555-4555-8555-555555555501',
        '66666666-6666-4666-8666-666666666601',
        { sessionId: '66666666-6666-4666-8666-666666666601' },
      ),
    ConflictException,
  );
});

test('avatar helper saves PNG to platform/avatars/, rejects spoofed/0-byte/oversize files, streams bytes, and cleans up on remove', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const tempRoot = await mkdtemp(path.join(tmpdir(), 'libos-avatar-'));
  const prevRoot = process.env.UPLOAD_ROOT;
  process.env.UPLOAD_ROOT = tempRoot;
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  let storedKey: string | null = null;
  let storedMime: string | null = null;
  let revision = 1;
  const fakeDs = {
    isInitialized: true,
    query: async (sql: string) => {
      if (sql.includes('SELECT avatar_storage_key, avatar_mime')) {
        return [{ avatar_storage_key: storedKey, avatar_mime: storedMime }];
      }
      return [];
    },
    transaction: async (fn: (tx: { query: (sql: string, params?: unknown[]) => Promise<unknown> }) => Promise<unknown>) =>
      fn({
        query: async (sql: string, params?: unknown[]) => {
          if (sql.includes('SELECT avatar_storage_key, revision')) return [{ avatar_storage_key: storedKey, revision }];
          if (sql.includes('UPDATE public.users')) {
            storedKey = (params?.[1] as string | undefined) ?? null;
            storedMime = (params?.[2] as string | undefined) ?? null;
            revision += 1;
            return [[{ revision }], 1];
          }
          return [];
        },
      }),
  } as unknown as DataSource;

  try {
    const actorId = '55555555-5555-4555-8555-555555555501';
    await assert.rejects(() => saveOwnAvatar(fakeDs, actorId, { originalname: 'empty.png', mimetype: 'image/png', size: 0, buffer: Buffer.alloc(0) }), BadRequestException);
    await assert.rejects(() => saveOwnAvatar(fakeDs, actorId, { originalname: 'evil.png', mimetype: 'image/png', size: 10, buffer: Buffer.from('MZ fake exe') }), BadRequestException);
    await assert.rejects(() => saveOwnAvatar(fakeDs, actorId, { originalname: 'big.png', mimetype: 'image/png', size: 3 * 1024 * 1024, buffer: Buffer.concat([pngBytes, Buffer.alloc(3 * 1024 * 1024)]) }), BadRequestException);

    const saved = await saveOwnAvatar(fakeDs, actorId, { originalname: 'me.png', mimetype: 'image/png', size: pngBytes.length, buffer: pngBytes });
    assert.equal(saved.hasAvatar, true);
    assert.equal(saved.mimeType, 'image/png');
    assert.ok(storedKey);

    const streamed = await readOwnAvatar(fakeDs, actorId);
    assert.deepEqual(streamed.buffer, pngBytes);
    assert.equal(streamed.mimeType, 'image/png');

    const removed = await removeOwnAvatar(fakeDs, actorId);
    assert.equal(removed.hasAvatar, false);
    assert.equal(storedKey, null);
    await assert.rejects(() => readOwnAvatar(fakeDs, actorId), NotFoundException);

    const badReadDs = {
      isInitialized: true,
      query: async () => {
        throw { code: '22P02' };
      },
    } as unknown as DataSource;
    await assert.rejects(() => readOwnAvatar(badReadDs, 'not-a-uuid'), BadRequestException);
  } finally {
    if (prevRoot === undefined) delete process.env.UPLOAD_ROOT;
    else process.env.UPLOAD_ROOT = prevRoot;
    await rm(tempRoot, { recursive: true, force: true });
  }
});
