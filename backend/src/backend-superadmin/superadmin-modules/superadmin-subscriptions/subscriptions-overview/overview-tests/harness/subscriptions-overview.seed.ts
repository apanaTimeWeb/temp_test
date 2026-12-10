// RESPONSIBILITY: Superadmin module artifact for subscriptions-overview.seed.ts.
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import {
  SUBSCRIPTIONS_OVERVIEW_MOCK_HISTORY,
  SUBSCRIPTIONS_OVERVIEW_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-tests/fixtures/mock-scenarios.js';

export function seedSubscriptionsOverviewRepository(
  repository: SuperadminSubscriptionsOverviewSearchRepository,
): void {
  repository.seed(SUBSCRIPTIONS_OVERVIEW_MOCK_SCENARIOS, SUBSCRIPTIONS_OVERVIEW_MOCK_HISTORY);
}
