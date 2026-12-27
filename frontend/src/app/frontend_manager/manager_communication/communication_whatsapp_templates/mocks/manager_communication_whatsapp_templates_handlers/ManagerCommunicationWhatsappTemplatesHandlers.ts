import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/config/manager_communication_whatsapp_templates.url_config';
import { MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/mocks/scenarios/manager_communication_whatsapp_templates.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-communication-whatsapp-templates';

export const managerWhatsappTemplatesHandlers = [
  http.get(`*${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}`, ({ request }) => {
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
      message: 'Templates loaded.',
      data:
        mode === 'empty'
          ? MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS.empty
          : MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS.backendRows,
      requestId: TEST_REQUEST_ID,
    });
  }),
  http.get(`*${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}/:id/preview`, () =>
    HttpResponse.json({
      success: true,
      message: 'Preview ready.',
      data: {
        ...MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS.backendRows[0],
        renderedPreview: 'Hello Aarav, your fee is due.',
      },
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.patch(`*${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}/:id`, () =>
    HttpResponse.json({
      success: true,
      message: 'Template updated.',
      data: MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS.backendRows[0],
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.post(`*${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}/:id/reset-default`, () =>
    HttpResponse.json({
      success: true,
      message: 'Template reset to default.',
      data: MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS.backendRows[0],
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.post(`*${MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API.LIST}/:id/test`, () =>
    HttpResponse.json(
      {
        success: true,
        message: 'Test queued.',
        data: { logId: 'log-1', templateId: 'tpl-1', phone: '9000000001', status: 'QUEUED', providerStatus: 'NOT_CONFIGURED' },
        requestId: TEST_REQUEST_ID,
      },
      { status: StatusCodes.CREATED },
    ),
  ),
];
