import { SuperadminUsageOverviewSearchRepository } from '../../overview-repositories/superadmin-usage-overview-search.repository.ts';
import { USAGE_OVERVIEW_MOCK_SCENARIOS } from '../fixtures/mock-scenarios.ts';

export function seedUsageOverviewRepository(
  repository: SuperadminUsageOverviewSearchRepository,
): void {
  repository.seed(USAGE_OVERVIEW_MOCK_SCENARIOS);
}
