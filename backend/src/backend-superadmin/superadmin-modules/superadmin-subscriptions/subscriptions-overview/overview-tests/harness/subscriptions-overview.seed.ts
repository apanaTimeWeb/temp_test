import { SuperadminSubscriptionsOverviewSearchRepository } from '../../overview-repositories/superadmin-subscriptions-overview-search.repository.ts';
import {
  SUBSCRIPTIONS_OVERVIEW_MOCK_HISTORY,
  SUBSCRIPTIONS_OVERVIEW_MOCK_SCENARIOS,
} from '../fixtures/mock-scenarios.ts';

export function seedSubscriptionsOverviewRepository(
  repository: SuperadminSubscriptionsOverviewSearchRepository,
): void {
  repository.seed(SUBSCRIPTIONS_OVERVIEW_MOCK_SCENARIOS, SUBSCRIPTIONS_OVERVIEW_MOCK_HISTORY);
}
