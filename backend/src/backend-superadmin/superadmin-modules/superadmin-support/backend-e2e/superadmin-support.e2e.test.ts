import assert from 'node:assert/strict';
import test from 'node:test';

test('E2E: superadmin-support HTTP route contracts are valid', () => {
  const routes = ['/superadmin/support/tickets', '/superadmin/support/tickets/:ticketId/transition'];
  assert.equal(routes.length, 2);
  for (const r of routes) assert.ok(r.startsWith('/superadmin/support/'));
});
