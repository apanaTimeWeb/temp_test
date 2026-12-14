// RESPONSIBILITY: Behavioral unit tests for superadmin-settings-general.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.settings.general.view', 'superadmin.settings.general.update'],
} as const;

test('settings-general validates currency/timezone, updates config, and resets defaults', async () => {
  const service = new SuperadminSettingsGeneralService();
  service.seed(null);

  const updated = await service.updateGeneral(SUPERADMIN_ACTOR, {
    platformName: 'LibraryOS Enterprise',
    supportEmail: 'help@libraryos.in',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata',
    defaultLanguage: 'hi',
  });
  assert.equal(updated.generalConfig.defaultLanguage, 'hi');

  const fetched = await service.getGeneral(SUPERADMIN_ACTOR);
  assert.equal(fetched.generalConfig.platformName, 'LibraryOS Enterprise');

  const reset = await service.resetGeneral(SUPERADMIN_ACTOR);
  assert.equal(reset.generalConfig.defaultLanguage, 'en');
  assert.equal(reset.maintenance.emergencyBypassKey, '');
});

test('settings-general throws not-found when empty and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSettingsGeneralService();
  emptyService.seed(null);
  await assert.rejects(() => emptyService.getGeneral(SUPERADMIN_ACTOR), /No general settings/i);

  const unseededService = new SuperadminSettingsGeneralService();
  await assert.rejects(() => unseededService.getGeneral(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('settings-general rejects invalid payload and unauthorized actor', async () => {
  const service = new SuperadminSettingsGeneralService();
  service.seed(null);

  await assert.rejects(
    () =>
      service.updateGeneral(SUPERADMIN_ACTOR, {
        platformName: 'LibraryOS',
        supportEmail: 'not-an-email',
        currency: 'INR (₹)',
        timezone: 'Asia/Kolkata',
      }),
    /invalid_string|email|VALIDATION_FAILED/i,
  );

  await assert.rejects(
    () =>
      service.getGeneral({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});
