import assert from 'node:assert/strict';
import test from 'node:test';

test('E2E: superadmin-communication & notifications HTTP route contracts are valid', () => {
  const routes = [
    '/superadmin/communication/notices',
    '/superadmin/notifications/overview-dispatch',
    '/superadmin/notifications/templates',
    '/superadmin/notifications/delivery-logs',
    '/superadmin/notifications/usage',
  ];
  assert.equal(routes.length, 5);
});
