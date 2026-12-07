import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '../../active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.ts';
import { ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS } from '../fixtures/mock-scenarios.ts';

export function seedActiveSubscribersRepository(
  repository: SuperadminSubscriptionsActiveSubscribersReadRepository,
): void {
  repository.seed(ACTIVE_SUBSCRIBERS_MOCK_SCENARIOS);
}
