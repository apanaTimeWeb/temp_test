import { MANAGER_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_manager/manager_finance/finance_security_deposits/config/manager_finance_security_deposits.url_config';
import { MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_security_deposits/mocks/scenarios/manager_finance_security_deposits.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type SecurityDepositsMockScenario =
  | 'populated'
  | 'empty'
  | 'serverError'
  | 'unauthorized'
  | 'timeout';

const MEMBER_OPTIONS_FIXTURE = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    smartId: 'LIB-201',
    name: 'Rohan Gupta',
    seatCode: 'A-12',
    currency: 'INR',
  },
] as const;

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-deposits-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, error: errorCode, errorCode, statusCode: status, requestId: 'msw-deposits-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 6 verified backend endpoints owned by
 * manager_finance/finance_security_deposits.
 */
export function createManagerFinanceSecurityDepositsHandlers(
  scenario: SecurityDepositsMockScenario = 'populated',
) {
  const base = `*${MANAGER_FINANCE_SECURITY_DEPOSITS_API.LIST}`;

  return [
    http.get(`*${MANAGER_FINANCE_SECURITY_DEPOSITS_API.MEMBERS}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MEMBER_OPTIONS_FIXTURE));
    }),

    http.get(`*${MANAGER_FINANCE_SECURITY_DEPOSITS_API.EXPORT_CSV}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(
        buildEnvelope({
          filename: 'manager_security_deposits.csv',
          csv: scenario === 'empty' ? 'id,studentName\n' : 'id,studentName\n201,Rohan Gupta\n',
          count: scenario === 'empty' ? 0 : 1,
        }),
      );
    }),

    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      const rows = scenario === 'empty' ? [] : MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS.backendDomainRows;
      return HttpResponse.json(buildEnvelope(rows));
    }),

    http.post(`*${MANAGER_FINANCE_SECURITY_DEPOSITS_API.CREATE}`, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { memberId: string; depositAmountMinor: number; mode: string; seatCode?: string; collectedDate?: string };
      return HttpResponse.json(
        buildEnvelope({
          ...MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS.backendDomainRows[0],
          memberId: body.memberId,
          depositAmountMinor: body.depositAmountMinor,
          seatCode: body.seatCode ?? null,
          status: 'HELD',
        }),
        { status: StatusCodes.CREATED },
      );
    }),

    http.post(`${base}/:id/deduct`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { deductionAmountMinor: number; reason: string };
      return HttpResponse.json(
        buildEnvelope({
          ...MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS.backendDomainRows[0],
          id: String(params.id),
          deductionAmountMinor: body.deductionAmountMinor,
          deductionReason: body.reason,
        }),
      );
    }),

    http.post(`${base}/:id/refund`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(
        buildEnvelope({
          ...MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS.backendDomainRows[0],
          id: String(params.id),
          status: 'REFUNDED',
          refundedDate: '2026-04-20',
        }),
      );
    }),
  ];
}

export const managerFinanceSecurityDepositsHandlers = createManagerFinanceSecurityDepositsHandlers('populated');
