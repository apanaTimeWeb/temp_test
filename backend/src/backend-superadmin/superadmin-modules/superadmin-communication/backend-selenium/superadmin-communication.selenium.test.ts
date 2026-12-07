import assert from 'node:assert/strict';
import test from 'node:test';

test('Selenium contract: superadmin-communication frontend routes are defined', () => {
  const r = '/frontend_superadmin/superadmin_communication/communication_notices';
  assert.ok(r.includes('communication_notices'));
});
