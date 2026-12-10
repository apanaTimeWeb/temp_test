// RESPONSIBILITY: Superadmin module artifact for usage-overview.seed.ts.
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import { USAGE_OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-tests/fixtures/mock-scenarios.js';

export function seedUsageOverviewRepository(
  repository: SuperadminUsageOverviewSearchRepository,
): void {
  repository.seed(USAGE_OVERVIEW_MOCK_SCENARIOS);
}
