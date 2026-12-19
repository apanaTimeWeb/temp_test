import { MANAGER_SETTINGS_HELP_SUPPORT_API } from '@/app/frontend_manager/manager_settings/settings_help_support/config/manager_settings_help_support.url_config';
import { delay, http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-settings-help-support';

export type ManagerSettingsHelpSupportMswScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function respond(scenario: ManagerSettingsHelpSupportMswScenario, data: unknown) {
  return async () => {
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
    return HttpResponse.json({ success: true, message: 'OK', data, requestId: TEST_REQUEST_ID });
  };
}

/** Scenario-aware MSW v2 handlers covering all 5 verified settings_help_support endpoints. */
export function createManagerSettingsHelpSupportHandlers(scenario: ManagerSettingsHelpSupportMswScenario = 'populated') {
  const emptyList = scenario === 'empty';
  return [
    http.get(`*${MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS}`, respond(scenario, emptyList ? [] : [{ id: 'tkt-1', subject: 'Test Ticket', category: 'Technical', priority: 'Medium', status: 'Open', createdAt: '2026-01-01T00:00:00Z' }])),
    http.get(`*/api/v1/manager/settings/help-support/tickets/:id`, ({ params }) =>
      respond(scenario, { id: String(params.id), subject: 'Test Ticket', category: 'Technical', priority: 'Medium', status: 'Open', createdAt: '2026-01-01T00:00:00Z' })(),
    ),
    http.get(`*${MANAGER_SETTINGS_HELP_SUPPORT_API.ANNOUNCEMENTS}`, respond(scenario, emptyList ? [] : [{ id: 'ann-1', title: 'Test Notice', body: 'Sample announcement', publishedAt: '2026-01-01T00:00:00Z' }])),
    http.get(`*${MANAGER_SETTINGS_HELP_SUPPORT_API.SYSTEM_STATUS}`, respond(scenario, { databaseConnected: true, serverTimeUtc: '2026-01-01T00:00:00Z', services: [{ name: 'api', status: 'operational' }] })),
    http.post(`*${MANAGER_SETTINGS_HELP_SUPPORT_API.CREATE_TICKET}`, async ({ request }) => {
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
      return HttpResponse.json({ success: true, message: 'Created', data: { id: 'tkt-new', ticketCode: 'TKT-1001' }, requestId: TEST_REQUEST_ID }, { status: 201 });
    }),
  ];
}
