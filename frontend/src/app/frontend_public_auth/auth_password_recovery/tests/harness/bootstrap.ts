import { worker } from '@/infrastructure/msw/browser';
import {
  createPublicAuthPasswordRecoveryHandlers,
  type PublicAuthPasswordRecoveryScenarioKey,
} from '@/app/frontend_public_auth/auth_password_recovery/mocks/handlers/public_auth_password_recovery.handlers';

/** Registers MSW password-recovery scenario handlers on the canonical /api/auth/forgot-password path. */
export function bootstrapPublicAuthPasswordRecoveryMocks(
  scenario: PublicAuthPasswordRecoveryScenarioKey = 'ACTIVE_RECORDS',
): void {
  worker.use(...createPublicAuthPasswordRecoveryHandlers('/api/auth/forgot-password', scenario));
}
