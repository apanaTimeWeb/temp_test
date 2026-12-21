import { delay, http, HttpResponse } from 'msw';
import { PUBLIC_AUTH_REGISTRATION_API } from '@/app/frontend_public_auth/auth_account_registration/config/public_auth_registration.url_config';
import { PUBLIC_AUTH_REGISTRATION_SCENARIOS } from '@/app/frontend_public_auth/auth_account_registration/mocks/scenarios/public_auth_registration.scenarios';

export type PublicAuthRegistrationScenarioKey = keyof typeof PUBLIC_AUTH_REGISTRATION_SCENARIOS;

/** Creates MSW handlers matching the configured registration API endpoint. */
export function createPublicAuthRegistrationHandlers(
  endpoint = PUBLIC_AUTH_REGISTRATION_API.signup,
  scenario: PublicAuthRegistrationScenarioKey = 'ACTIVE_RECORDS',
) {
  return [
    http.post(endpoint, async () => {
      const active = PUBLIC_AUTH_REGISTRATION_SCENARIOS[scenario];
      if ('delayMs' in active && active.delayMs) {
        await delay(active.delayMs);
      }
      return HttpResponse.json(active.envelope, { status: active.status });
    }),
  ];
}
