// RESPONSIBILITY: Standalone seed for features-overview (offline test execution).
// FLOW: unit tests -> features-overview.seed.ts -> seeded in-memory state

import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { FEATURES_OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-tests/fixtures/superadmin-features-overview-mock-scenarios.js';

export function seedFeaturesOverviewRepository(
  repository: SuperadminFeaturesOverviewSearchRepository,
): void {
  repository.seed(FEATURES_OVERVIEW_MOCK_SCENARIOS);
}
