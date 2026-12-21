import { worker } from '@/infrastructure/msw/browser';
import { PUBLIC_AUTH_SIGN_IN_API } from '@/app/frontend_public_auth/auth_sign_in/config/public_auth_sign_in.url_config';
import {
  createPublicAuthSignInHandlers,
  type PublicAuthSignInScenarioKey,
} from '@/app/frontend_public_auth/auth_sign_in/mocks/handlers/public_auth_sign_in.handlers';

/** Registers MSW sign-in handlers against the configured login API path. */
export function bootstrapPublicAuthSignInMocks(scenario: PublicAuthSignInScenarioKey = 'ACTIVE_RECORDS'): void {
  worker.use(...createPublicAuthSignInHandlers(PUBLIC_AUTH_SIGN_IN_API.login, scenario));
}
