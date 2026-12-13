// RESPONSIBILITY: Behavioral unit tests for superadmin-settings-library-configuration.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: [
    'superadmin.settings.library_config.view',
    'superadmin.settings.library_config.update',
  ],
} as const;

test('settings-library-configuration validates, persists defaults, and checks notification readiness', async () => {
  const service = new SuperadminSettingsLibraryConfigurationService();
  service.seed(null, 2);

  const updated = await service.updateDefaults(SUPERADMIN_ACTOR, {
    appName: 'LibraryOS',
    primaryColor: '#2563EB',
    secondaryColor: '#FACC15',
    gracePeriod: 10,
    penaltyPerDay: 25,
    enableLateFees: true,
    daysBefore: 15,
    enableAutoSuspend: true,
    enableAutoRestore: true,
    upiId: 'libraryos@icici',
    acceptCash: true,
    acceptUpi: true,
    acceptCard: true,
    acceptBank: false,
    libraryName: 'Standard Library',
    libraryTimezone: 'Asia/Kolkata',
    libraryCurrency: 'INR',
  });
  assert.equal(updated.gracePeriod, 10);

  const fetched = await service.getDefaults(SUPERADMIN_ACTOR);
  assert.equal(fetched.libraryName, 'Standard Library');

  const conn = await service.testNotificationConnection(SUPERADMIN_ACTOR);
  assert.equal(conn.data.connected, true);
  assert.equal(conn.data.activeProvidersCount, 2);
});

test('settings-library-configuration throws not-found when empty and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSettingsLibraryConfigurationService();
  emptyService.seed(null, 0);
  await assert.rejects(() => emptyService.getDefaults(SUPERADMIN_ACTOR), /No library configuration/i);

  const conn = await emptyService.testNotificationConnection(SUPERADMIN_ACTOR);
  assert.equal(conn.data.connected, false);

  const unseededService = new SuperadminSettingsLibraryConfigurationService();
  await assert.rejects(() => unseededService.getDefaults(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('settings-library-configuration rejects unauthorized actor', async () => {
  const service = new SuperadminSettingsLibraryConfigurationService();
  service.seed(null);
  await assert.rejects(
    () =>
      service.getDefaults({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});
