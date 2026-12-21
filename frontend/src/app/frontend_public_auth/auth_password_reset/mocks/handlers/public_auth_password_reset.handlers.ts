import { delay, http, HttpResponse } from 'msw';
import { PUBLIC_AUTH_PASSWORD_RESET_API } from '@/app/frontend_public_auth/auth_password_reset/config/public_auth_password_reset.url_config';
import { PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS } from '@/app/frontend_public_auth/auth_password_reset/mocks/scenarios/public_auth_password_reset.scenarios';

export type PublicAuthPasswordResetScenarioKey = keyof typeof PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS;

/** Creates MSW handlers matching the configured password-reset API endpoint. */
export function createPublicAuthPasswordResetHandlers(
  endpoint = PUBLIC_AUTH_PASSWORD_RESET_API.resetPassword,
  scenario: PublicAuthPasswordResetScenarioKey = 'ACTIVE_RECORDS',
) {
  return [
    http.post(endpoint, async () => {
      const active = PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS[scenario];
      if ('delayMs' in active && active.delayMs) {
        await delay(active.delayMs);
      }
      return HttpResponse.json(active.envelope, { status: active.status });
    }),
  ];
}
