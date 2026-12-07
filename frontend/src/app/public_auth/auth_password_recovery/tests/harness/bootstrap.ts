import { worker } from '@/infrastructure/msw/browser';
import {
  createPublicAuthPasswordRecoveryHandlers,
  type PublicAuthPasswordRecoveryScenarioKey,
} from '@/app/public_auth/auth_password_recovery/mocks/handlers/public_auth_password_recovery.handlers';

export function bootstrapPublicAuthPasswordRecoveryMocks(
  scenario: PublicAuthPasswordRecoveryScenarioKey = 'ACTIVE_RECORDS',
): void {
  worker.use(...createPublicAuthPasswordRecoveryHandlers('/api/v1/auth/forgot-password', scenario));
}
