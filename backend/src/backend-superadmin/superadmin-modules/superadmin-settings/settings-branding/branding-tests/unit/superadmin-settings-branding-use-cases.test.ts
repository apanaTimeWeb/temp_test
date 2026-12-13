// RESPONSIBILITY: Behavioral unit tests for superadmin-settings-branding.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSettingsBrandingService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.settings.branding.view', 'superadmin.settings.branding.update'],
} as const;

test('settings-branding validates hex colors and persists state', async () => {
  const service = new SuperadminSettingsBrandingService();
  service.seed(null);

  const updated = await service.updateBranding(SUPERADMIN_ACTOR, {
    libraryName: 'Takshila Cloud',
    tagline: 'Modern Reading Spaces',
    primaryColor: '#1D4ED8',
    accentColor: '#F59E0B',
  });
  assert.equal(updated.libraryName, 'Takshila Cloud');

  const fetched = await service.getBranding(SUPERADMIN_ACTOR);
  assert.equal(fetched.primaryColor, '#1D4ED8');

  await assert.rejects(
    () =>
      service.updateBranding(SUPERADMIN_ACTOR, {
        libraryName: 'Takshila Cloud',
        tagline: 'Invalid hex',
        primaryColor: 'red',
        accentColor: '#F59E0B',
      }),
    /invalid_string|regex|VALIDATION_FAILED/i,
  );
});

test('settings-branding throws not-found when no branding exists and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSettingsBrandingService();
  emptyService.seed(null);
  await assert.rejects(() => emptyService.getBranding(SUPERADMIN_ACTOR), /No branding settings/i);

  const unseededService = new SuperadminSettingsBrandingService();
  await assert.rejects(() => unseededService.getBranding(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('settings-branding rejects unauthorized actor', async () => {
  const service = new SuperadminSettingsBrandingService();
  service.seed(null);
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
