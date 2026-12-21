import { worker } from '@/infrastructure/msw/browser';
import {
  createPublicAuthSignInHandlers,
  type PublicAuthSignInScenarioKey,
} from '@/app/frontend_public_auth/auth_sign_in/mocks/handlers/public_auth_sign_in.handlers';

/** Registers MSW sign-in handlers against the host-rewritten `/api/auth/login` route. */
export function bootstrapPublicAuthSignInMocks(scenario: PublicAuthSignInScenarioKey = 'ACTIVE_RECORDS'): void {
  worker.use(...createPublicAuthSignInHandlers('/api/auth/login', scenario));
}
