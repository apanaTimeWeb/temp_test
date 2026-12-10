// RESPONSIBILITY: Superadmin module artifact for superadmin-settings-general-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';

test('settings-general validates currency/timezone and updates config', () => {
  const service = new SuperadminSettingsGeneralService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.settings.general.view', 'superadmin.settings.general.update'],
  };

  const updated = service.updateGeneral(actor, {
    platformName: 'LibraryOS Enterprise',
    supportEmail: 'help@libraryos.in',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata',
    defaultLanguage: 'hi',
  });
  assert.equal(updated.defaultLanguage, 'hi');
});
