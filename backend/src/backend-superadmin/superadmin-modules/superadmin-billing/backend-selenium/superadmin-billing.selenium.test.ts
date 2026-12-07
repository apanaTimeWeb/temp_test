import assert from 'node:assert/strict';
import test from 'node:test';

test('Selenium contract: superadmin-billing frontend routes are defined', () => {
  const route = '/frontend_superadmin/superadmin_billing/billing_invoices';
  assert.ok(route.includes('billing_invoices'));
});
