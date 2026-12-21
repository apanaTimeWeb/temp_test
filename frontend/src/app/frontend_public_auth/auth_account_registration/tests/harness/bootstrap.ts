import { worker } from '@/infrastructure/msw/browser';
import {
  createPublicAuthRegistrationHandlers,
  type PublicAuthRegistrationScenarioKey,
} from '@/app/frontend_public_auth/auth_account_registration/mocks/handlers/public_auth_registration.handlers';

/** Registers MSW registration scenario handlers on the canonical /api/auth/signup path. */
export function bootstrapPublicAuthRegistrationMocks(
  scenario: PublicAuthRegistrationScenarioKey = 'ACTIVE_RECORDS',
): void {
  worker.use(...createPublicAuthRegistrationHandlers('/api/auth/signup', scenario));
}
