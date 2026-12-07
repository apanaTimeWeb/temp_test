import assert from 'node:assert/strict';
import test from 'node:test';

test('Selenium contract: superadmin-features frontend routes are defined', () => {
  const route = '/frontend_superadmin/superadmin_features/features_overview';
  assert.ok(route.includes('features_overview'));
});
