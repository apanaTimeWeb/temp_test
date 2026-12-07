import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminSettingsLibraryConfigurationService } from '../../library-configuration-services/superadmin-settings-library-configuration.service.ts';

test('settings-library-configuration validates and updates defaults', () => {
  const service = new SuperadminSettingsLibraryConfigurationService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: [
      'superadmin.settings.library_config.view',
      'superadmin.settings.library_config.update',
    ],
  };

  const updated = service.updateDefaults(actor, {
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
});
