import { MANAGER_FINANCE_SUBSCRIPTIONS_API } from '@/app/frontend_manager/manager_finance/finance_subscriptions/config/manager_finance_subscriptions.url_config';
import { MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST } from '@/app/frontend_manager/manager_finance/finance_subscriptions/mocks/scenarios/manager_finance_subscriptions.scenarios';
import { http, HttpResponse } from 'msw';

export type SubscriptionsMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-subscriptions-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode: status, requestId: 'msw-subscriptions-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 6 verified backend endpoints owned by
 * manager_finance/finance_subscriptions.
 */
export function createManagerFinanceSubscriptionsHandlers(scenario: SubscriptionsMockScenario = 'populated') {
  const base = `*${MANAGER_FINANCE_SUBSCRIPTIONS_API.LIST}`;

  return [
    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST));
    }),

    http.get(`*${MANAGER_FINANCE_SUBSCRIPTIONS_API.EXPORT_CSV}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(buildEnvelope({ filename: 'manager_subscriptions.csv', csv: 'id,studentName\n', count: scenario === 'empty' ? 0 : 1 }));
    }),

    http.get(`${base}/:id`, ({ params }) => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(buildEnvelope({ ...MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST[0], id: String(params.id) }));
    }),

    http.patch(`${base}/:id/cancel`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(buildEnvelope({ ...MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST[0], id: String(params.id), status: 'CANCELLED' }));
    }),

    http.post(`${base}/:id/renew`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { amountPaidMinor: number };
      return HttpResponse.json(buildEnvelope({ ...MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST[0], id: String(params.id), paidAmountMinor: body.amountPaidMinor, status: 'ACTIVE' }));
    }),

    http.post(`${base}/:id/upgrade`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { newPlanName: string; newShiftName: string };
      return HttpResponse.json(buildEnvelope({ ...MANAGER_FINANCE_SUBSCRIPTIONS_SCENARIO_LIST[0], id: String(params.id), planName: body.newPlanName, shiftName: body.newShiftName }));
    }),
  ];
}

export const managerFinanceSubscriptionsHandlers = createManagerFinanceSubscriptionsHandlers('populated');
