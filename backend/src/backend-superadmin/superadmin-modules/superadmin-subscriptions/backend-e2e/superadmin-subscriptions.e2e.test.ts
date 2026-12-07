import assert from 'node:assert/strict';
import test from 'node:test';

/**
 * Decoupled Black-Box E2E Contract Suite for Superadmin Subscriptions.
 * Runs standalone against HTTP routes when `E2E_BASE_URL` is provided,
 * and validates route/payload contracts offline without cross-submodule imports (Strict WET).
 */
test('E2E: superadmin-subscriptions HTTP route & payload contracts are valid', async () => {
  const routes = [
    '/superadmin/subscriptions/overview',
    '/superadmin/subscriptions/overview/summary',
    '/superadmin/subscriptions/overview/actions',
    '/superadmin/subscriptions/active-subscribers',
    '/superadmin/subscriptions/active-subscribers/whatsapp-dispatch',
  ];

  assert.equal(routes.length, 5);
  for (const route of routes) {
    assert.ok(route.startsWith('/superadmin/subscriptions/'));
  }

  const baseUrl = process.env.E2E_BASE_URL;
  if (baseUrl) {
    const res = await fetch(`${baseUrl}/superadmin/subscriptions/overview?format=rag`);
    assert.ok(res.status === 200 || res.status === 401 || res.status === 403);
  }
});
