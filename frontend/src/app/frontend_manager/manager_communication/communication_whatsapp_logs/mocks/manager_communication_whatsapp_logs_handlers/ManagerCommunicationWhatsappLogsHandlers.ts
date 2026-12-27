import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/config/manager_communication_whatsapp_logs.url_config';
import { MANAGER_COMMUNICATION_WHATSAPP_LOGS_SCENARIOS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/mocks/scenarios/manager_communication_whatsapp_logs.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-communication-whatsapp-logs';

export const managerWhatsappLogsHandlers = [
  http.get(`*${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}`, ({ request }) => {
    const mode = new URL(request.url).searchParams.get('__testMode');
    if (mode === 'error') {
      return HttpResponse.json(
        { success: false, message: 'Server error', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: TEST_REQUEST_ID },
        { status: StatusCodes.INTERNAL_SERVER_ERROR },
      );
    }
    if (mode === 'unauthorized') {
      return HttpResponse.json(
        { success: false, message: 'Unauthorized', data: null, error: 'UNAUTHORIZED', errorCode: 'UNAUTHORIZED', statusCode: StatusCodes.UNAUTHORIZED, requestId: TEST_REQUEST_ID },
        { status: StatusCodes.UNAUTHORIZED },
      );
    }
    if (mode === 'timeout') {
      return HttpResponse.json(
        { success: false, message: 'Gateway timeout', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'NETWORK_TIMEOUT', statusCode: StatusCodes.GATEWAY_TIMEOUT, requestId: TEST_REQUEST_ID },
        { status: StatusCodes.GATEWAY_TIMEOUT },
      );
    }
    return HttpResponse.json({
      success: true,
      message: 'Logs loaded.',
      data:
        mode === 'empty'
          ? MANAGER_COMMUNICATION_WHATSAPP_LOGS_SCENARIOS.empty
          : MANAGER_COMMUNICATION_WHATSAPP_LOGS_SCENARIOS.backendRows,
      requestId: TEST_REQUEST_ID,
    });
  }),
  http.get(`*${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.EXPORT_CSV}`, () =>
    HttpResponse.json({
      success: true,
      message: 'CSV ready.',
      data: { filename: 'whatsapp_logs.csv', csv: 'id,status\nwa-1,DELIVERED', count: 1 },
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.post(`*${MANAGER_COMMUNICATION_WHATSAPP_LOGS_API.LIST}/:id/resend`, () =>
    HttpResponse.json(
      {
        success: true,
        message: 'Queued.',
        data: { ...MANAGER_COMMUNICATION_WHATSAPP_LOGS_SCENARIOS.backendRows[1], status: 'PENDING', providerStatus: 'NOT_CONFIGURED' },
        requestId: TEST_REQUEST_ID,
      },
      { status: StatusCodes.CREATED },
    ),
  ),
];
