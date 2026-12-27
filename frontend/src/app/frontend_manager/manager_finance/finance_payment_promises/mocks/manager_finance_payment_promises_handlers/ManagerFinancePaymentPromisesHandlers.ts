import { MANAGER_FINANCE_PAYMENT_PROMISES_API } from '@/app/frontend_manager/manager_finance/finance_payment_promises/config/manager_finance_payment_promises.url_config';
import { MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_payment_promises/mocks/scenarios/manager_finance_payment_promises.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type PaymentPromisesMockScenario =
  | 'populated'
  | 'empty'
  | 'serverError'
  | 'unauthorized'
  | 'timeout';

const MEMBER_CANDIDATE_FIXTURES = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    smartId: 'LIB-1005',
    name: 'Rohan Gupta',
    phone: '9876500005',
    seat: 'A-12',
    status: 'ACTIVE',
    dueFeeMinor: 250000,
  },
] as const;

function buildEnvelope<T>(data: T, message = 'OK') {
  return {
    success: true,
    message,
    data,
    requestId: 'msw-payment-promises-req',
  };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    {
      success: false,
      message,
      data: null,
      error: errorCode,
      errorCode,
      statusCode: status,
      requestId: 'msw-payment-promises-err',
    },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 6 verified backend endpoints owned by
 * manager_finance/finance_payment_promises.
 */
export function createManagerFinancePaymentPromisesHandlers(
  scenario: PaymentPromisesMockScenario = 'populated',
) {
  const apiUrl = (path: string) => `*${path}`;
  const updatePath = `*${MANAGER_FINANCE_PAYMENT_PROMISES_API.LIST}/:id`;
  const markPaidPath = `*${MANAGER_FINANCE_PAYMENT_PROMISES_API.LIST}/:id/mark-paid`;

  return [
    http.get(apiUrl(MANAGER_FINANCE_PAYMENT_PROMISES_API.LIST), () => {
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      }
      if (scenario === 'unauthorized') {
        return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      }
      if (scenario === 'timeout') {
        return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      }
      const rows = scenario === 'empty' ? [] : MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows;
      return HttpResponse.json(buildEnvelope(rows));
    }),

    http.get(apiUrl(MANAGER_FINANCE_PAYMENT_PROMISES_API.MEMBERS), () => {
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      }
      if (scenario === 'unauthorized') {
        return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      }
      const rows = scenario === 'empty' ? [] : MEMBER_CANDIDATE_FIXTURES;
      return HttpResponse.json(buildEnvelope(rows));
    }),

    http.get(apiUrl(MANAGER_FINANCE_PAYMENT_PROMISES_API.EXPORT_CSV), () => {
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      }
      return HttpResponse.json(
        buildEnvelope({
          filename: 'manager_payment_promises.csv',
          csv: scenario === 'empty' ? 'id,studentName\n' : 'id,studentName\n101,Rohan Gupta\n',
          count: scenario === 'empty' ? 0 : 1,
        }),
      );
    }),

    http.post(apiUrl(MANAGER_FINANCE_PAYMENT_PROMISES_API.CREATE), async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      }
      const body = (await request.clone().json()) as {
        memberId: string;
        promisedAmountMinor: number;
        expectedDate: string;
        notes?: string;
      };
      return HttpResponse.json(
        buildEnvelope({
          ...MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows[0],
          memberId: body.memberId,
          promisedAmountMinor: body.promisedAmountMinor,
          expectedDate: body.expectedDate,
          notes: body.notes ?? null,
        }),
        { status: StatusCodes.CREATED },
      );
    }),

    http.patch(updatePath, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      }
      const body = (await request.clone().json()) as {
        promisedAmountMinor?: number;
        expectedDate?: string;
        notes?: string;
      };
      return HttpResponse.json(
        buildEnvelope({
          ...MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows[0],
          id: String(params.id),
          promisedAmountMinor: body.promisedAmountMinor ?? MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows[0].promisedAmountMinor,
          expectedDate: body.expectedDate ?? MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows[0].expectedDate,
          notes: body.notes ?? null,
        }),
      );
    }),

    http.post(markPaidPath, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      }
      return HttpResponse.json(
        buildEnvelope({
          ...MANAGER_FINANCE_PAYMENT_PROMISES_SCENARIOS.backendDomainRows[0],
          id: String(params.id),
          status: 'FULFILLED',
          fulfilledDate: '2026-04-20',
        }),
      );
    }),
  ];
}

export const managerFinancePaymentPromisesHandlers = createManagerFinancePaymentPromisesHandlers('populated');
