// RESPONSIBILITY: Behavioral unit tests for superadmin-settings-library-configuration using explicit repository port doubles and fail-closed DB checks.

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SuperadminSettingsLibraryConfigurationReadRepository,
  type SuperadminLibraryConfigurationDefaultsRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-read.repository.js';
import {
  type LibraryConfigurationRepositoryPort,
  SuperadminSettingsLibraryConfigurationService,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';

const SUPERADMIN_ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000001',
  roleId: 'SUPERADMIN',
  permissions: [
    'superadmin.settings.library_config.view',
    'superadmin.settings.library_config.update',
  ],
} as const;

function createPortDouble(
  initial: SuperadminLibraryConfigurationDefaultsRecord | null = null,
  connected = true,
): LibraryConfigurationRepositoryPort {
  let state = initial;
  return {
    hasLiveDatabase: () => false,
    async getDefaultsAsync() {
      return state;
    },
    async saveDefaultsAsync(next) {
      state = next;
      return next;
    },
    async checkNotificationReadinessAsync() {
      return {
        connected: connected && Boolean(state?.notificationsEnabled ?? connected),
        activeProvidersCount: connected ? 1 : 0,
        channel: state?.notificationChannel ?? 'EMAIL',
      };
    },
  };
}

test('settings-library-configuration validates, persists defaults + logos/QR, and checks notification readiness', async () => {
  const service = new SuperadminSettingsLibraryConfigurationService(createPortDouble(null, true));

  const updated = await service.updateDefaults(SUPERADMIN_ACTOR, {
    appName: 'LibraryOS',
    primaryColor: '#2563EB',
    secondaryColor: '#FACC15',
    logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
    logoFileName: 'logo.png',
    gracePeriod: 10,
    penaltyPerDay: 25,
    enableLateFees: true,
    daysBefore: 15,
    enableAutoSuspend: true,
    enableAutoRestore: true,
    upiId: 'libraryos@icici',
    upiQrUrl: 'data:image/png;base64,iVBORw0KGgo=',
    upiQrFileName: 'qr.png',
    acceptCash: true,
    acceptUpi: true,
    acceptCard: true,
    acceptBank: false,
    notificationsEnabled: true,
    notificationChannel: 'WHATSAPP',
    notificationSenderId: 'LIBRARY_WA',
    libraryName: 'Standard Library',
    libraryTimezone: 'Asia/Kolkata',
    libraryCurrency: 'INR',
  });
  assert.equal(updated.gracePeriod, 10);
  assert.equal(updated.notificationChannel, 'WHATSAPP');
  assert.equal(updated.logoFileName, 'logo.png');

  const fetched = await service.getDefaults(SUPERADMIN_ACTOR);
  assert.equal(fetched.libraryName, 'Standard Library');

  const conn = await service.testNotificationConnection(SUPERADMIN_ACTOR);
  assert.equal(conn.data.connected, true);
  assert.equal(conn.data.channel, 'WHATSAPP');
});

test('settings-library-configuration throws not-found when empty and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSettingsLibraryConfigurationService(createPortDouble(null, false));
  await assert.rejects(() => emptyService.getDefaults(SUPERADMIN_ACTOR), /No library configuration/i);

  const conn = await emptyService.testNotificationConnection(SUPERADMIN_ACTOR);
  assert.equal(conn.data.connected, false);

  const liveRepo = new SuperadminSettingsLibraryConfigurationReadRepository();
  const unseededService = new SuperadminSettingsLibraryConfigurationService(liveRepo);
  await assert.rejects(() => unseededService.getDefaults(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('settings-library-configuration rejects invalid image URLs and unauthorized actor', async () => {
  const service = new SuperadminSettingsLibraryConfigurationService(createPortDouble(null));
  await assert.rejects(
    () =>
      service.updateDefaults(SUPERADMIN_ACTOR, {
        appName: 'LibraryOS',
        primaryColor: '#2563EB',
        secondaryColor: '#FACC15',
        logoUrl: 'javascript:alert(1)',
        gracePeriod: 3,
        penaltyPerDay: 10,
        enableLateFees: true,
        daysBefore: 7,
        enableAutoSuspend: true,
        enableAutoRestore: true,
        upiId: 'lib@upi',
        acceptCash: true,
        acceptUpi: true,
        acceptCard: true,
        acceptBank: true,
        libraryName: 'Standard Library',
        libraryTimezone: 'Asia/Kolkata',
        libraryCurrency: 'INR',
      }),
    /Image URL|VALIDATION_FAILED/i,
  );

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
