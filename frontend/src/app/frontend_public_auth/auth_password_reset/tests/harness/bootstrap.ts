import { worker } from '@/infrastructure/msw/browser';
import {
  createPublicAuthPasswordResetHandlers,
  type PublicAuthPasswordResetScenarioKey,
} from '@/app/frontend_public_auth/auth_password_reset/mocks/handlers/public_auth_password_reset.handlers';

/** Registers MSW password-reset scenario handlers on the canonical /api/auth/reset-password path. */
export function bootstrapPublicAuthPasswordResetMocks(
  scenario: PublicAuthPasswordResetScenarioKey = 'ACTIVE_RECORDS',
): void {
  worker.use(...createPublicAuthPasswordResetHandlers('/api/auth/reset-password', scenario));
}
