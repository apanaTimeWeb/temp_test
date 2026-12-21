import { delay, http, HttpResponse } from 'msw';
import { PUBLIC_AUTH_REGISTRATION_SCENARIOS } from '@/app/frontend_public_auth/auth_account_registration/mocks/scenarios/public_auth_registration.scenarios';

export type PublicAuthRegistrationScenarioKey = keyof typeof PUBLIC_AUTH_REGISTRATION_SCENARIOS;

/** Creates MSW handlers matching the live rewrite route POST /api/auth/signup. */
export function createPublicAuthRegistrationHandlers(
  endpoint = '/api/auth/signup',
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
