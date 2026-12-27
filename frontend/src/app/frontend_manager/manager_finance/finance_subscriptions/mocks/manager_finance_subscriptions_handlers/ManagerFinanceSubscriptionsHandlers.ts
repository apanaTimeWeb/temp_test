import { MANAGER_FINANCE_SUBSCRIPTIONS_API } from '@/app/frontend_manager/manager_finance/finance_subscriptions/config/manager_finance_subscriptions.url_config';
import { MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST } from '@/app/frontend_manager/manager_finance/finance_subscriptions/mocks/scenarios/manager_finance_subscriptions.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type SubscriptionsMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

const OPTIONS_FIXTURE = {
  plans: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Monthly Full Day', durationDays: 30, priceMinor: 150000, currency: 'INR', branchApplicability: 'ALL', shiftRatesMinor: { fullday: 150000 } }],
  shifts: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Morning Shift', monthlyPriceMinor: 80000 }],
};

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-subscriptions-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, error: errorCode, errorCode, statusCode: status, requestId: 'msw-subscriptions-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 8 verified backend endpoints owned by
 * manager_finance/finance_subscriptions.
 */
export function createManagerFinanceSubscriptionsHandlers(scenario: SubscriptionsMockScenario = 'populated') {
  const base = `*${MANAGER_FINANCE_SUBSCRIPTIONS_API.LIST}`;

  return [
    http.get(`*${MANAGER_FINANCE_SUBSCRIPTIONS_API.OPTIONS}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? { plans: [], shifts: [] } : OPTIONS_FIXTURE));
    }),

    http.get(`*${MANAGER_FINANCE_SUBSCRIPTIONS_API.EXPORT_CSV}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(buildEnvelope({ filename: 'manager_subscriptions.csv', csv: 'id,studentName\n', count: scenario === 'empty' ? 0 : 1 }));
    }),

    http.post(`*${MANAGER_FINANCE_SUBSCRIPTIONS_API.BULK_NOTIFY}`, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { channel: 'SMS' | 'EMAIL'; subscriptionIds: string[] };
      return HttpResponse.json(buildEnvelope({ channel: body.channel, queuedCount: body.subscriptionIds.length, skippedCount: 0 }));
    }),

    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST));
    }),

    http.get(`${base}/:id`, ({ params }) => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(buildEnvelope({ ...MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST[0], id: String(params.id) }));
    }),

    http.patch(`${base}/:id/cancel`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(buildEnvelope({ ...MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST[0], id: String(params.id), status: 'CANCELLED' }));
    }),

    http.post(`${base}/:id/renew`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { amountPaidMinor: number };
      return HttpResponse.json(buildEnvelope({ ...MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST[0], id: String(params.id), paidAmountMinor: body.amountPaidMinor, status: 'ACTIVE' }));
    }),

    http.post(`${base}/:id/upgrade`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { newPlanName: string; newShiftName: string };
      return HttpResponse.json(buildEnvelope({ ...MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST[0], id: String(params.id), planName: body.newPlanName, shiftName: body.newShiftName }));
    }),
  ];
}

export const managerFinanceSubscriptionsHandlers = createManagerFinanceSubscriptionsHandlers('populated');
