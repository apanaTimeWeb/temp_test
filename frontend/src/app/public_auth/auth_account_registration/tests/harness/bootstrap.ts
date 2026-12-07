import { worker } from '@/infrastructure/msw/browser';
import {
  createPublicAuthRegistrationHandlers,
  type PublicAuthRegistrationScenarioKey,
} from '@/app/public_auth/auth_account_registration/mocks/handlers/public_auth_registration.handlers';

export function bootstrapPublicAuthRegistrationMocks(scenario: PublicAuthRegistrationScenarioKey = 'ACTIVE_RECORDS'): void {
  worker.use(...createPublicAuthRegistrationHandlers('/api/v1/auth/signup', scenario));
}
