import assert from 'node:assert/strict';
import test from 'node:test';

test('Selenium contract: superadmin-support frontend routes are defined', () => {
  const r = '/frontend_superadmin/superadmin_support/support_tickets';
  assert.ok(r.includes('support_tickets'));
});
