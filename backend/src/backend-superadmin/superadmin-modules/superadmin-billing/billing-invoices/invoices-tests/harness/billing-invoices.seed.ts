// RESPONSIBILITY: Standalone seed for billing-invoices (offline test execution).
// FLOW: unit tests -> billing-invoices.seed.ts -> seeded in-memory state

import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { BILLING_INVOICES_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-tests/fixtures/superadmin-billing-invoices-mock-scenarios.js';

export function seedBillingInvoicesRepository(
  repository: SuperadminBillingInvoicesSearchRepository,
): void {
  repository.seed(BILLING_INVOICES_MOCK_SCENARIOS);
}
