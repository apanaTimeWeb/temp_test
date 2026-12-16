// RESPONSIBILITY: Behavioral unit tests for superadmin-settings-branding using explicit repository port doubles and fail-closed DB checks.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSettingsBrandingReadRepository, type SuperadminSettingsBrandingRecord } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-read.repository.js';
import {
  type BrandingRepositoryPort,
  SuperadminSettingsBrandingService,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';

const SUPERADMIN_ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000001',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.settings.branding.view', 'superadmin.settings.branding.update'],
} as const;

function createPortDouble(initial: SuperadminSettingsBrandingRecord | null = null): BrandingRepositoryPort {
  let state = initial;
  return {
    hasLiveDatabase: () => false,
    async getBrandingAsync() {
      return state;
    },
    async saveBrandingAsync(next) {
      state = next;
      return next;
    },
  };
}

test('settings-branding validates hex colors, optional safe logoUrl, and persists state', async () => {
  const service = new SuperadminSettingsBrandingService(createPortDouble(null));

  const updated = await service.updateBranding(SUPERADMIN_ACTOR, {
    libraryName: 'Takshila Cloud',
    tagline: 'Modern Reading Spaces',
    primaryColor: '#1D4ED8',
    accentColor: '#F59E0B',
    logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
    logoFileName: 'takshila-logo.png',
  });
  assert.equal(updated.libraryName, 'Takshila Cloud');
  assert.equal(updated.logoFileName, 'takshila-logo.png');

  const fetched = await service.getBranding(SUPERADMIN_ACTOR);
  assert.equal(fetched.primaryColor, '#1D4ED8');
  assert.equal(fetched.logoUrl, 'data:image/png;base64,iVBORw0KGgo=');

  await assert.rejects(
    () =>
      service.updateBranding(SUPERADMIN_ACTOR, {
        libraryName: 'Takshila Cloud',
        tagline: 'Invalid hex',
        primaryColor: 'red',
        accentColor: '#F59E0B',
      }),
    /invalid|hex|string|regex/i,
  );
});

test('settings-branding throws not-found when no branding exists and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSettingsBrandingService(createPortDouble(null));
  await assert.rejects(() => emptyService.getBranding(SUPERADMIN_ACTOR), /No branding settings/i);

  const liveRepo = new SuperadminSettingsBrandingReadRepository();
  const unseededService = new SuperadminSettingsBrandingService(liveRepo);
  await assert.rejects(() => unseededService.getBranding(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('settings-branding rejects unauthorized actor', async () => {
  const service = new SuperadminSettingsBrandingService(createPortDouble(null));
  await assert.rejects(
    () =>
      service.getBranding({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});
