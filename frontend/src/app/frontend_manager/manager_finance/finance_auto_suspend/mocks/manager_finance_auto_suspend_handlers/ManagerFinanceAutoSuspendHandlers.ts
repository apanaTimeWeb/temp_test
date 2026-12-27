import { MANAGER_FINANCE_AUTO_SUSPEND_API } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/config/manager_finance_auto_suspend.url_config';
import { MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/mocks/scenarios/manager_finance_auto_suspend.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

const REQ_ID = 'msw-finance-auto-suspend';

function errorJson(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, error: errorCode, errorCode, statusCode: status, requestId: REQ_ID },
    { status },
  );
}

export const managerFinanceAutoSuspendHandlers = [
  http.get(`*${MANAGER_FINANCE_AUTO_SUSPEND_API.EXPORT_CSV}`, () =>
    HttpResponse.json({
      success: true,
      message: 'OK',
      data: { filename: 'manager-auto-suspend.csv', csv: 'id,studentName\n301,Sample\n', count: 1 },
      requestId: REQ_ID,
    }),
  ),
  http.post(`*${MANAGER_FINANCE_AUTO_SUSPEND_API.KIOSK_CHECK}`, async ({ request }) => {
    const body = (await request.clone().json()) as { memberId: string };
    return HttpResponse.json({
      success: true,
      message: 'OK',
      data: {
        memberId: body.memberId,
        allowed: true,
        reason: 'ACTIVE',
        status: 'ACTIVE',
        daysOverdue: 0,
        hasActivePaymentPromise: false,
        suspendedSince: null,
        isBlacklisted: false,
      },
      requestId: REQ_ID,
    });
  }),
  http.get(`*${MANAGER_FINANCE_AUTO_SUSPEND_API.LIST}`, ({ request }) => {
    const mode = new URL(request.url).searchParams.get('__testMode');
    if (mode === 'error') return errorJson(StatusCodes.INTERNAL_SERVER_ERROR, 'SERVER_ERROR', 'Server error');
    if (mode === 'unauthorized') return errorJson(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
    if (mode === 'timeout') return errorJson(StatusCodes.GATEWAY_TIMEOUT, 'NETWORK_TIMEOUT', 'Timeout');
    return HttpResponse.json({
      success: true,
      message: 'OK',
      data: mode === 'empty' ? [] : MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS.backendDomainRows,
      requestId: REQ_ID,
    });
  }),
  http.post(`*/api/v1/manager/finance/auto-suspend/:id/suspend`, ({ request, params }) => {
    if (!request.headers.get('Idempotency-Key')) {
      return errorJson(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Missing key');
    }
    return HttpResponse.json({
      success: true,
      message: 'Suspended',
      data: { ...MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS.backendDomainRows[0], id: String(params.id), status: 'SUSPENDED' },
      requestId: REQ_ID,
    });
  }),
  http.post(`*/api/v1/manager/finance/auto-suspend/:id/reinstate`, ({ request, params }) => {
    if (!request.headers.get('Idempotency-Key')) {
      return errorJson(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Missing key');
    }
    return HttpResponse.json({
      success: true,
      message: 'Reinstated',
      data: { ...MANAGER_FINANCE_AUTO_SUSPEND_SCENARIOS.backendDomainRows[0], id: String(params.id), status: 'ACTIVE' },
      requestId: REQ_ID,
    });
  }),
];
