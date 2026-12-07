import { worker } from '@/infrastructure/msw/browser';
import {
  createPublicAuthPasswordResetHandlers,
  type PublicAuthPasswordResetScenarioKey,
} from '@/app/public_auth/auth_password_reset/mocks/handlers/public_auth_password_reset.handlers';

export function bootstrapPublicAuthPasswordResetMocks(
  scenario: PublicAuthPasswordResetScenarioKey = 'ACTIVE_RECORDS',
): void {
  worker.use(...createPublicAuthPasswordResetHandlers('/api/v1/auth/reset-password', scenario));
}
