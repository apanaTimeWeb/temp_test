import { worker } from '@/infrastructure/msw/browser';
import { PUBLIC_AUTH_PASSWORD_RESET_API } from '@/app/frontend_public_auth/auth_password_reset/config/public_auth_password_reset.url_config';
import {
  createPublicAuthPasswordResetHandlers,
  type PublicAuthPasswordResetScenarioKey,
} from '@/app/frontend_public_auth/auth_password_reset/mocks/handlers/public_auth_password_reset.handlers';

/** Registers MSW password-reset scenario handlers on the configured API path. */
export function bootstrapPublicAuthPasswordResetMocks(
  scenario: PublicAuthPasswordResetScenarioKey = 'ACTIVE_RECORDS',
): void {
  worker.use(...createPublicAuthPasswordResetHandlers(PUBLIC_AUTH_PASSWORD_RESET_API.resetPassword, scenario));
}
