// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-settings-profile (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { randomBytes, scryptSync } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';

import { ADMINSETTINGSPROFILE_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-tests/fixtures/admin-settings-profile-8states.fixture.js';
import { createAdminSettingsProfileHarness } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-tests/harness/admin-settings-profile.harness.js';
import { mapAdminSettingsProfileListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile-rag.mapper.js';
import { AdminSettingsProfileMapper } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';
import { AdminSettingsProfileReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-read.repository.js';
import { AdminSettingsProfileWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.js';
import { AdminSettingsProfileService } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.js';
import { AdminSettingsProfileValidationException } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-exceptions/admin-settings-profile.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminSettingsProfile unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSETTINGSPROFILE_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSPROFILE_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSettingsProfileHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSettingsProfileListToRag(ADMINSETTINGSPROFILE_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-settings-profile');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('getProfile falls back to superadmin_libraries metadata when profile row does not exist yet', async () => {
    const mapper = new AdminSettingsProfileMapper();
    const readRepo = {
      findByLibraryId: async () => null,
      findLibraryFallback: async () => ({
        id: LIB_ID,
        name: 'Takshila Central Library',
        contact_email: 'owner@takshila.org',
        contact_phone: '+919876543210',
      }),
    } as unknown as AdminSettingsProfileReadRepository;
    const writeRepo = {} as AdminSettingsProfileWriteRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminSettingsProfileService(ds, readRepo, writeRepo, mapper);

    await assert.rejects(() => service.getProfile('invalid'), AdminSettingsProfileValidationException);

    const res = await service.getProfile(LIB_ID);
    assert.equal(res.success, true);
    assert.equal(res.data.libraryName, 'Takshila Central Library');
    assert.equal(res.data.initials, 'TC');
  });

  it('changePassword validates actor, verifies current scrypt password, and updates without runtime DDL', async () => {
    const mapper = new AdminSettingsProfileMapper();
    const salt = randomBytes(16).toString('hex');
    const hash = `${salt}:${scryptSync('OldPass123', salt, 64).toString('hex')}`;
    const capture = { updatedHash: '' };

    const readRepo = {
      findUserForPasswordChange: async () => ({ id: USER_ID, email: 'admin@takshila.org', password_hash: hash }),
    } as unknown as AdminSettingsProfileReadRepository;
    const writeRepo = {
      updateUserPassword: async (_m: EntityManager, _u: string, _e: string, nextHash: string) => {
        capture.updatedHash = nextHash;
      },
    } as unknown as AdminSettingsProfileWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminSettingsProfileService(ds, readRepo, writeRepo, mapper);

    await assert.rejects(() => service.changePassword(undefined, {}), UnauthorizedException);
    await assert.rejects(
      () => service.changePassword(USER_ID, { currentPassword: 'Wrong123', newPassword: 'NewPass123', confirmPassword: 'NewPass123' }),
      AdminSettingsProfileValidationException,
    );

    const ok = await service.changePassword(USER_ID, {
      currentPassword: 'OldPass123',
      newPassword: 'NewPass123',
      confirmPassword: 'NewPass123',
    });
    assert.equal(ok.data.updated, true);
    assert.equal(ok.data.mustChangePassword, false);
    assert.ok(capture.updatedHash.includes(':'));
  });

  it('redacts contactEmail, contactPhone, and ipAddress in RAG projection and uses libraryName as title', () => {
    const rag = mapAdminSettingsProfileListToRag([
      {
        id: LIB_ID,
        libraryName: 'Takshila Central Library',
        contactEmail: 'owner@takshila.org',
        contactPhone: '+919876543210',
        ipAddress: '192.0.2.10',
        businessTimezone: 'Asia/Kolkata',
      },
    ]) as Array<{ title: string; metadata: Record<string, unknown> }>;

    assert.equal(rag[0].title, 'Takshila Central Library');
    assert.equal('contactEmail' in rag[0].metadata, false);
    assert.equal('contactPhone' in rag[0].metadata, false);
    assert.equal('ipAddress' in rag[0].metadata, false);
    assert.equal(rag[0].metadata.businessTimezone, 'Asia/Kolkata');
  });

  it('updateProfile trims and persists bio and derived initials', async () => {
    const mapper = new AdminSettingsProfileMapper();
    const captured: Record<string, unknown>[] = [];
    const readRepo = {
      findByLibraryId: async () => null,
      findLibraryFallback: async () => ({
        id: LIB_ID,
        name: 'Takshila Central Library',
        contact_email: 'owner@takshila.org',
        contact_phone: '+919876543210',
      }),
    } as unknown as AdminSettingsProfileReadRepository;
    const writeRepo = {
      upsertProfile: async (_m: EntityManager, input: Record<string, unknown>) => {
        captured.push(input);
        return mapper.toDomain({
          id: LIB_ID,
          library_id: LIB_ID,
          library_name: String(input.libraryName),
          initials: String(input.initials),
          contact_email: String(input.contactEmail),
          contact_phone: String(input.contactPhone),
          business_timezone: 'Asia/Kolkata',
          currency_code: 'INR',
          logo_url: null,
          bio: input.bio === undefined ? null : String(input.bio),
          license_key: null,
          saas_subscription_status: 'Active',
          saas_plan_id: null,
          saas_subscription_id: null,
          platform_config_default_id: null,
          updated_at: new Date().toISOString(),
        });
      },
    } as unknown as AdminSettingsProfileWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminSettingsProfileService(ds, readRepo, writeRepo, mapper);

    const res = await service.updateProfile(LIB_ID, {
      libraryName: 'Takshila Study Hall',
      contactEmail: 'ADMIN@takshila.org',
      contactPhone: '+919876543210',
      bio: '  Updated library bio  ',
    });

    assert.equal(res.success, true);
    assert.equal(captured[0].bio, 'Updated library bio');
    assert.equal(captured[0].initials, 'TS');
    assert.equal(res.data.bio, 'Updated library bio');
    assert.equal(res.data.contactEmail, 'admin@takshila.org');
  });
});
