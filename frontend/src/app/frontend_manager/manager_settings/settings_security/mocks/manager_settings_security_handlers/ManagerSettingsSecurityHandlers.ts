import { MANAGER_SETTINGS_SECURITY_API } from '@/app/frontend_manager/manager_settings/settings_security/config/manager_settings_security.url_config';
import { delay, http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-settings-security';

export type ManagerSettingsSecurityMswScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

async function guardWrite(scenario: ManagerSettingsSecurityMswScenario, request: Request, status: number, data: unknown) {
  if (scenario === 'timeout') {
    await delay(500);
    return HttpResponse.error();
  }
  if (scenario === 'unauthorized') {
    return HttpResponse.json({ success: false, message: 'Unauthorized', data: null, errorCode: 'UNAUTHORIZED', statusCode: 401, requestId: TEST_REQUEST_ID }, { status: 401 });
  }
  if (scenario === 'serverError') {
    return HttpResponse.json({ success: false, message: 'Synthetic server error', data: null, errorCode: 'INTERNAL_SERVER_ERROR', statusCode: 500, requestId: TEST_REQUEST_ID }, { status: 500 });
  }
  const idemKey = request.headers.get('Idempotency-Key');
  if (!idemKey || !idemKey.trim()) {
    return HttpResponse.json({ success: false, message: 'Missing Idempotency-Key header', data: null, errorCode: 'MISSING_IDEMPOTENCY_KEY', statusCode: 400, requestId: TEST_REQUEST_ID }, { status: 400 });
  }
  return HttpResponse.json({ success: true, message: 'OK', data, requestId: TEST_REQUEST_ID }, { status });
}

/** Scenario-aware MSW v2 handlers covering all 5 verified settings_security endpoints. */
export function createManagerSettingsSecurityHandlers(scenario: ManagerSettingsSecurityMswScenario = 'populated') {
  return [
    http.get(`*${MANAGER_SETTINGS_SECURITY_API.SECURITY}`, async () => {
      if (scenario === 'timeout') {
        await delay(500);
        return HttpResponse.error();
      }
      if (scenario === 'unauthorized') {
        return HttpResponse.json({ success: false, message: 'Unauthorized', data: null, errorCode: 'UNAUTHORIZED', statusCode: 401, requestId: TEST_REQUEST_ID }, { status: 401 });
      }
      if (scenario === 'serverError') {
        return HttpResponse.json({ success: false, message: 'Synthetic server error', data: null, errorCode: 'INTERNAL_SERVER_ERROR', statusCode: 500, requestId: TEST_REQUEST_ID }, { status: 500 });
      }
      return HttpResponse.json({
        success: true,
        message: 'OK',
        data: scenario === 'empty'
          ? { mfaRequired: false, activeSessions: [], loginHistory: [] }
          : { mfaRequired: true, activeSessions: [{ id: 'sess-1', isCurrent: true }], loginHistory: [] },
        requestId: TEST_REQUEST_ID,
      });
    }),
    http.patch(`*${MANAGER_SETTINGS_SECURITY_API.PASSWORD}`, ({ request }) =>
      guardWrite(scenario, request, 200, { updated: true, mustChangePassword: false }),
    ),
    http.patch(`*${MANAGER_SETTINGS_SECURITY_API.SECURITY}`, ({ request }) =>
      guardWrite(scenario, request, 200, { mfaRequired: true }),
    ),
    http.post(`*${MANAGER_SETTINGS_SECURITY_API.REVOKE_OTHER_SESSIONS}`, ({ request }) =>
      guardWrite(scenario, request, 200, { revokedCount: 1 }),
    ),
    http.delete(`*/api/v1/manager/settings/security/sessions/:sessionId`, ({ request, params }) =>
      guardWrite(scenario, request, 200, { revokedSessionId: String(params.sessionId) }),
    ),
  ];
}
