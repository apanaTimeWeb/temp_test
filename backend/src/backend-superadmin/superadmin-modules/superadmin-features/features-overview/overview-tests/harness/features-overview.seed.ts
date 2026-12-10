// RESPONSIBILITY: Superadmin module artifact for features-overview.seed.ts.
import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { FEATURES_OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-tests/fixtures/mock-scenarios.js';

export function seedFeaturesOverviewRepository(
  repository: SuperadminFeaturesOverviewSearchRepository,
): void {
  repository.seed(FEATURES_OVERVIEW_MOCK_SCENARIOS);
}
