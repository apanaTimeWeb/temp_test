import { SuperadminFeaturesOverviewSearchRepository } from '../../overview-repositories/superadmin-features-overview-search.repository.ts';
import { FEATURES_OVERVIEW_MOCK_SCENARIOS } from '../fixtures/mock-scenarios.ts';

export function seedFeaturesOverviewRepository(
  repository: SuperadminFeaturesOverviewSearchRepository,
): void {
  repository.seed(FEATURES_OVERVIEW_MOCK_SCENARIOS);
}
