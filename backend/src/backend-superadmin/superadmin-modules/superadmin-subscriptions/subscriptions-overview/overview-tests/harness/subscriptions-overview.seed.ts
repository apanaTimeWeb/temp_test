// RESPONSIBILITY: Standalone seed for subscriptions-overview (offline test execution).
// FLOW: unit tests -> subscriptions-overview.seed.ts -> seeded in-memory state

import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import {
  SUBSCRIPTIONS_OVERVIEW_MOCK_HISTORY,
  SUBSCRIPTIONS_OVERVIEW_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-tests/fixtures/superadmin-subscriptions-overview-mock-scenarios.js';

export function seedSubscriptionsOverviewRepository(
  repository: SuperadminSubscriptionsOverviewSearchRepository,
): void {
  repository.seed(SUBSCRIPTIONS_OVERVIEW_MOCK_SCENARIOS, SUBSCRIPTIONS_OVERVIEW_MOCK_HISTORY);
}
