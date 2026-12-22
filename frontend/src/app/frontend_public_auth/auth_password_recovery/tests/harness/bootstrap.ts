import { worker } from '@/infrastructure/msw/browser';
import { PUBLIC_AUTH_PASSWORD_RECOVERY_API } from '@/app/frontend_public_auth/auth_password_recovery/config/public_auth_password_recovery.url_config';
import {
  createPublicAuthPasswordRecoveryHandlers,
  type PublicAuthPasswordRecoveryScenarioKey,
} from '@/app/frontend_public_auth/auth_password_recovery/mocks/handlers/public_auth_password_recovery.handlers';

/** Registers MSW password-recovery scenario handlers on the configured API path. */
export function bootstrapPublicAuthPasswordRecoveryMocks(
  scenario: PublicAuthPasswordRecoveryScenarioKey = 'ACTIVE_RECORDS',
): void {
  worker.use(...createPublicAuthPasswordRecoveryHandlers(PUBLIC_AUTH_PASSWORD_RECOVERY_API.forgotPassword, scenario));
}
