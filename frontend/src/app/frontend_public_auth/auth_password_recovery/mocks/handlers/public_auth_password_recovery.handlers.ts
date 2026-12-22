import { delay, http, HttpResponse } from 'msw';
import { PUBLIC_AUTH_PASSWORD_RECOVERY_API } from '@/app/frontend_public_auth/auth_password_recovery/config/public_auth_password_recovery.url_config';
import { PUBLIC_AUTH_PASSWORD_RECOVERY_SCENARIOS } from '@/app/frontend_public_auth/auth_password_recovery/mocks/scenarios/public_auth_password_recovery.scenarios';

export type PublicAuthPasswordRecoveryScenarioKey = keyof typeof PUBLIC_AUTH_PASSWORD_RECOVERY_SCENARIOS;

/** Creates MSW handlers matching the configured password-recovery API endpoint. */
export function createPublicAuthPasswordRecoveryHandlers(
  endpoint = PUBLIC_AUTH_PASSWORD_RECOVERY_API.forgotPassword,
  scenario: PublicAuthPasswordRecoveryScenarioKey = 'ACTIVE_RECORDS',
) {
  return [
    http.post(endpoint, async () => {
      const active = PUBLIC_AUTH_PASSWORD_RECOVERY_SCENARIOS[scenario];
      if ('delayMs' in active && active.delayMs) {
        await delay(active.delayMs);
      }
      return HttpResponse.json(active.envelope, { status: active.status });
    }),
  ];
}
