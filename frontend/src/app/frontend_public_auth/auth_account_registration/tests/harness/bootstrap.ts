import { worker } from '@/infrastructure/msw/browser';
import { PUBLIC_AUTH_REGISTRATION_API } from '@/app/frontend_public_auth/auth_account_registration/config/public_auth_registration.url_config';
import {
  createPublicAuthRegistrationHandlers,
  type PublicAuthRegistrationScenarioKey,
} from '@/app/frontend_public_auth/auth_account_registration/mocks/handlers/public_auth_registration.handlers';

/** Registers MSW registration scenario handlers on the configured registration API path. */
export function bootstrapPublicAuthRegistrationMocks(
  scenario: PublicAuthRegistrationScenarioKey = 'ACTIVE_RECORDS',
): void {
  worker.use(...createPublicAuthRegistrationHandlers(PUBLIC_AUTH_REGISTRATION_API.signup, scenario));
}
