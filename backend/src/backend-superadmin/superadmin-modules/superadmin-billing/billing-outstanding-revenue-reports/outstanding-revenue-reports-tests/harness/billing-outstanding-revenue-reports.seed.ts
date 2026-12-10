// RESPONSIBILITY: Superadmin module artifact for billing-outstanding-revenue-reports.seed.ts.
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.js';
import { OUTSTANDING_REVENUE_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-tests/fixtures/mock-scenarios.js';

export function seedOutstandingRevenueRepository(
  repository: SuperadminBillingOutstandingRevenueReportsReadRepository,
): void {
  repository.seed(OUTSTANDING_REVENUE_MOCK_SCENARIOS);
}
