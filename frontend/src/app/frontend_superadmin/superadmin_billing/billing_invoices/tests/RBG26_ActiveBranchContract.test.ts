// RESPONSIBILITY: Define source-level test coverage for billing invoices using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_billing/billing_invoices/tests/RBG26_ActiveBranchContract.test.ts -> module-local test harness/fixtures -> assertions and regression evidence.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const MODULE_ROOT = resolve(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_billing/billing_invoices',
);

describe('RBG-26 active route branch contract', () => {
  it('preserves the active route and excludes unreachable sibling render branches', () => {
    const source = readFileSync(resolve(MODULE_ROOT, 'components/SuperadminBillingInvoicesPageClient.tsx'), 'utf8');
    expect(source).toContain('SUPERADMIN_BILLING_INVOICES_ROUTES');
    expect(source).not.toContain("activeTab === 'promos' &&");
    expect(source).not.toContain("activeTab === 'transactions' &&");
  });

  it('removes unreachable sibling artifacts from the active route leaf', () => {
    const source = readFileSync(resolve(MODULE_ROOT, 'components/SuperadminBillingInvoicesPageClient.tsx'), 'utf8');
    expect(source).not.toContain('SuperadminBillingInvoicesPromoSchema');
    expect(source).not.toContain('SuperadminBillingPromoFormValues');
    expect(source).not.toContain('SUPERADMIN_BILLING_SAMPLE_PROMOS');
  });
});
