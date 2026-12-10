// RESPONSIBILITY: Superadmin module artifact for billing-invoices.seed.ts.
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { BILLING_INVOICES_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-tests/fixtures/mock-scenarios.js';

export function seedBillingInvoicesRepository(
  repository: SuperadminBillingInvoicesSearchRepository,
): void {
  repository.seed(BILLING_INVOICES_MOCK_SCENARIOS);
}
