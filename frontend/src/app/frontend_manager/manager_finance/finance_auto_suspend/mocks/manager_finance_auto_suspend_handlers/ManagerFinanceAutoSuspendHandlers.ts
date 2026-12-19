import { MANAGER_FINANCE_AUTO_SUSPEND_API } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/config/manager_finance_auto_suspend.url_config';
import { MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/mocks/scenarios/manager_finance_auto_suspend.scenarios';
import { http, HttpResponse } from 'msw';

const REQ_ID = 'msw-finance-auto-suspend';

export const managerFinanceAutoSuspendHandlers = [
  http.get(`*${MANAGER_FINANCE_AUTO_SUSPEND_API.LIST}`, ({ request }) => {
    const mode = new URL(request.url).searchParams.get('__testMode');
    if (mode === 'error') {
      return HttpResponse.json(
        { success: false, message: 'Server error', data: null, errorCode: 'SERVER_ERROR', statusCode: 500, requestId: REQ_ID },
        { status: 500 },
      );
    }
    if (mode === 'unauthorized') {
      return HttpResponse.json(
        { success: false, message: 'Unauthorized', data: null, errorCode: 'UNAUTHORIZED', statusCode: 401, requestId: REQ_ID },
        { status: 401 },
      );
    }
    if (mode === 'timeout') {
      return HttpResponse.json(
        { success: false, message: 'Timeout', data: null, errorCode: 'NETWORK_TIMEOUT', statusCode: 504, requestId: REQ_ID },
        { status: 504 },
      );
    }
    return HttpResponse.json({
      success: true,
      message: 'OK',
      data: mode === 'empty' ? [] : MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS.backendDomainRows,
      requestId: REQ_ID,
    });
  }),
  http.post(`*/api/v1/manager/finance/auto-suspend/:id/suspend`, ({ request, params }) => {
    const idem = request.headers.get('Idempotency-Key');
    if (!idem) {
      return HttpResponse.json(
        { success: false, message: 'Missing key', data: null, errorCode: 'MISSING_IDEMPOTENCY_KEY', statusCode: 400, requestId: REQ_ID },
        { status: 400 },
      );
    }
    return HttpResponse.json({
      success: true,
      message: 'Suspended',
      data: { ...MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS.backendDomainRows[0], id: String(params.id), status: 'SUSPENDED' },
      requestId: REQ_ID,
    });
  }),
  http.post(`*/api/v1/manager/finance/auto-suspend/:id/reinstate`, ({ request, params }) => {
    const idem = request.headers.get('Idempotency-Key');
    if (!idem) {
      return HttpResponse.json(
        { success: false, message: 'Missing key', data: null, errorCode: 'MISSING_IDEMPOTENCY_KEY', statusCode: 400, requestId: REQ_ID },
        { status: 400 },
      );
    }
    return HttpResponse.json({
      success: true,
      message: 'Reinstated',
      data: { ...MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS.backendDomainRows[0], id: String(params.id), status: 'ACTIVE' },
      requestId: REQ_ID,
    });
  }),
];
