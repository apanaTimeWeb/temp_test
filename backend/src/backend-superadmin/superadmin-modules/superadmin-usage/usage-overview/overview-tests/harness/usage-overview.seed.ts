// RESPONSIBILITY: Standalone seed for usage-overview (offline test execution).
// FLOW: unit tests -> usage-overview.seed.ts -> seeded in-memory state

import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import { USAGE_OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-tests/fixtures/superadmin-usage-overview-mock-scenarios.js';

export function seedUsageOverviewRepository(
  repository: SuperadminUsageOverviewSearchRepository,
): void {
  repository.seed(USAGE_OVERVIEW_MOCK_SCENARIOS);
}
