import { worker } from '@/infrastructure/msw/browser';
import {
  createPublicAuthSignInHandlers,
  type PublicAuthSignInScenarioKey,
} from '@/app/public_auth/auth_sign_in/mocks/handlers/public_auth_sign_in.handlers';

export function bootstrapPublicAuthSignInMocks(scenario: PublicAuthSignInScenarioKey = 'ACTIVE_RECORDS'): void {
  worker.use(...createPublicAuthSignInHandlers('/api/v1/auth/login', scenario));
}
