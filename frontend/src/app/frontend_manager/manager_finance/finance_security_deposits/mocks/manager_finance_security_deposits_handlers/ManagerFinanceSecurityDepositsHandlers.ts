import { MANAGER_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_manager/manager_finance/finance_security_deposits/config/manager_finance_security_deposits.url_config';
import { MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_security_deposits/mocks/scenarios/manager_finance_security_deposits.scenarios';
import { http, HttpResponse } from 'msw';

export type SecurityDepositsMockScenario =
  | 'populated'
  | 'empty'
  | 'serverError'
  | 'unauthorized'
  | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-deposits-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode: status, requestId: 'msw-deposits-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 4 verified backend endpoints owned by
 * manager_finance/finance_security_deposits.
 */
export function createManagerFinanceSecurityDepositsHandlers(
  scenario: SecurityDepositsMockScenario = 'populated',
) {
  const base = `*${MANAGER_FINANCE_SECURITY_DEPOSITS_API.LIST}`;

  return [
    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      const rows = scenario === 'empty' ? [] : MANAGER_FINANCE_SECURITY_DEPOSITS_SCENARIOS.backendDomainRows;
      return HttpResponse.json(buildEnvelope(rows));
    }),

    http.get(`*${MANAGER_FINANCE_SECURITY_DEPOSITS_API.EXPORT_CSV}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(
        buildEnvelope({
          filename: 'manager_security_deposits.csv',
          csv: scenario === 'empty' ? 'id,studentName\n' : 'id,studentName\n201,Rohan Gupta\n',
          count: scenario === 'empty' ? 0 : 1,
        }),
      );
    }),

    http.post(`${base}/:id/deduct`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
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
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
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
