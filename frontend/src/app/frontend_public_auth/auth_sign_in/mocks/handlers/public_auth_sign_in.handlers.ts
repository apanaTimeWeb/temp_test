import { delay, http, HttpResponse } from 'msw';
import { PUBLIC_AUTH_SIGN_IN_SCENARIOS } from '@/app/frontend_public_auth/auth_sign_in/mocks/scenarios/public_auth_sign_in.scenarios';

export type PublicAuthSignInScenarioKey = keyof typeof PUBLIC_AUTH_SIGN_IN_SCENARIOS;

/** Creates MSW handlers for the sign-in endpoint matching the active scenario fixture. */
export function createPublicAuthSignInHandlers(
  endpoint = '/api/auth/login',
  scenario: PublicAuthSignInScenarioKey = 'ACTIVE_RECORDS',
) {
  return [
    http.post(endpoint, async () => {
      const active = PUBLIC_AUTH_SIGN_IN_SCENARIOS[scenario];
      if ('delayMs' in active && active.delayMs) {
        await delay(active.delayMs);
      }
      return HttpResponse.json(active.envelope, { status: active.status });
    }),
  ];
}
