// RESPONSIBILITY: Behavioral unit tests for superadmin-settings-general using explicit repository port doubles and fail-closed DB checks.

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SuperadminSettingsGeneralReadRepository,
  type SuperadminSettingsGeneralRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-read.repository.js';
import {
  type SettingsGeneralRepositoryPort,
  SuperadminSettingsGeneralService,
} from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';

const SUPERADMIN_ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000001',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.settings.general.view', 'superadmin.settings.general.update'],
} as const;

function createPortDouble(initial: SuperadminSettingsGeneralRecord | null = null): SettingsGeneralRepositoryPort {
  let state = initial;
  return {
    hasLiveDatabase: () => false,
    async getGeneralAsync() {
      return state;
    },
    async saveGeneralAsync(next) {
      state = next;
      return next;
    },
  };
}

test('settings-general validates all domains, updates config, and resets defaults', async () => {
  const service = new SuperadminSettingsGeneralService(createPortDouble(null));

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

  const nestedUpdate = await service.updateGeneral(SUPERADMIN_ACTOR, {
    generalConfig: updated.generalConfig,
    branchDefaults: { defaultMemberCapacity: 750, openingTime: '07:00', closingTime: '22:00' },
  });
  assert.equal(nestedUpdate.branchDefaults.defaultMemberCapacity, 750);

  const reset = await service.resetGeneral(SUPERADMIN_ACTOR);
  assert.equal(reset.generalConfig.defaultLanguage, 'en');
  assert.equal(reset.maintenance.emergencyBypassKey, '');
});

test('settings-general throws not-found when empty and fails closed without DataSource', async () => {
  const emptyService = new SuperadminSettingsGeneralService(createPortDouble(null));
  await assert.rejects(() => emptyService.getGeneral(SUPERADMIN_ACTOR), /No general settings/i);

  const liveRepo = new SuperadminSettingsGeneralReadRepository();
  const unseededService = new SuperadminSettingsGeneralService(liveRepo);
  await assert.rejects(() => unseededService.getGeneral(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('settings-general rejects invalid payload, nested validation failure, and unauthorized actor', async () => {
  const service = new SuperadminSettingsGeneralService(createPortDouble(null));

  await assert.rejects(
    () =>
      service.updateGeneral(SUPERADMIN_ACTOR, {
        platformName: 'LibraryOS',
        supportEmail: 'not-an-email',
        currency: 'INR (₹)',
        timezone: 'Asia/Kolkata',
      }),
    /invalid|email|VALIDATION_FAILED/i,
  );

  await assert.rejects(
    () =>
      service.updateGeneral(SUPERADMIN_ACTOR, {
        generalConfig: {
          platformName: 'LibraryOS',
          supportEmail: 'help@libraryos.in',
          currency: 'INR (₹)',
          timezone: 'Asia/Kolkata',
          defaultLanguage: 'en',
        },
        securityPolicy: {
          minPasswordLength: 3,
        },
      }),
    />=|minPasswordLength|small|too_small/i,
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
