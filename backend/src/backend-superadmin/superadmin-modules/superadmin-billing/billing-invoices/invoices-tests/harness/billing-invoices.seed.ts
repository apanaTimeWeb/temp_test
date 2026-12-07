import { SuperadminBillingInvoicesSearchRepository } from '../../invoices-repositories/superadmin-billing-invoices-search.repository.ts';
import { BILLING_INVOICES_MOCK_SCENARIOS } from '../fixtures/mock-scenarios.ts';

export function seedBillingInvoicesRepository(
  repository: SuperadminBillingInvoicesSearchRepository,
): void {
  repository.seed(BILLING_INVOICES_MOCK_SCENARIOS);
}
