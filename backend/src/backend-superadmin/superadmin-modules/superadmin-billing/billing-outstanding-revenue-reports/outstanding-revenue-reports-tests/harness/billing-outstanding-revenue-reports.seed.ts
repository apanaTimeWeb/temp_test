import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '../../outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.ts';
import { OUTSTANDING_REVENUE_MOCK_SCENARIOS } from '../fixtures/mock-scenarios.ts';

export function seedOutstandingRevenueRepository(
  repository: SuperadminBillingOutstandingRevenueReportsReadRepository,
): void {
  repository.seed(OUTSTANDING_REVENUE_MOCK_SCENARIOS);
}
