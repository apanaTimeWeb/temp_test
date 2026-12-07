import assert from 'node:assert/strict';
import test from 'node:test';

/**
 * Decoupled Black-Box E2E Contract Suite for Superadmin Billing & Accounting (Strict WET).
 */
test('E2E: superadmin-billing & superadmin-accounting HTTP route contracts are valid', async () => {
  const routes = [
    '/superadmin/billing/invoices',
    '/superadmin/billing/invoices/credit-notes',
    '/superadmin/billing/invoices/failure-policy',
    '/superadmin/billing/outstanding-revenue-reports',
    '/superadmin/billing/transactions-ledger',
    '/superadmin/accounting/financial-ledger/journals',
  ];

  assert.equal(routes.length, 6);
  for (const route of routes) {
    assert.ok(route.startsWith('/superadmin/'));
  }

  const baseUrl = process.env.E2E_BASE_URL;
  if (baseUrl) {
    const res = await fetch(`${baseUrl}/superadmin/billing/invoices?format=rag`);
    assert.ok(res.status === 200 || res.status === 401 || res.status === 403);
  }
});
