// RESPONSIBILITY: Standalone seed for subscriptions-active-subscribers (offline test execution).
// FLOW: unit tests -> subscriptions-active-subscribers.seed.ts -> seeded in-memory state

import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';
import { ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-tests/fixtures/superadmin-subscriptions-active-subscribers-mock-scenarios.js';

export function seedActiveSubscribersRepository(
  repository: SuperadminSubscriptionsActiveSubscribersReadRepository,
): void {
  repository.seed(ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS);
}
