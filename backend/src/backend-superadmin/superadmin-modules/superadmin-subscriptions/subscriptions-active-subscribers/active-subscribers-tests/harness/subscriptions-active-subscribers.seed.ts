// RESPONSIBILITY: Superadmin module artifact for subscriptions-active-subscribers.seed.ts.
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';
import { ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-tests/fixtures/mock-scenarios.js';

export function seedActiveSubscribersRepository(
  repository: SuperadminSubscriptionsActiveSubscribersReadRepository,
): void {
  repository.seed(ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS);
}
