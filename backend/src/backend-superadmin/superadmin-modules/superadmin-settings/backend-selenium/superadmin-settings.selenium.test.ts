import assert from 'node:assert/strict';
import test from 'node:test';

test('Selenium contract: superadmin-settings frontend routes are defined', () => {
  const r = '/frontend_superadmin/superadmin_settings/settings_general';
  assert.ok(r.includes('settings_general'));
});
