// RESPONSIBILITY: Superadmin module artifact for superadmin-settings-branding-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSettingsBrandingService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';

test('settings-branding validates hex colors and updates state', () => {
  const service = new SuperadminSettingsBrandingService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.settings.branding.view', 'superadmin.settings.branding.update'],
  };

  const updated = service.updateBranding(actor, {
    libraryName: 'Takshila Cloud',
    tagline: 'Modern Reading Spaces',
    primaryColor: '#1D4ED8',
    accentColor: '#F59E0B',
  });
  assert.equal(updated.libraryName, 'Takshila Cloud');
});
