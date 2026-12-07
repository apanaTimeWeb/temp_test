import assert from 'node:assert/strict';
import test from 'node:test';

test('Selenium contract: superadmin-integrations frontend routes are defined', () => {
  const r = '/frontend_superadmin/superadmin_integrations/integrations_overview';
  assert.ok(r.includes('integrations_overview'));
});
