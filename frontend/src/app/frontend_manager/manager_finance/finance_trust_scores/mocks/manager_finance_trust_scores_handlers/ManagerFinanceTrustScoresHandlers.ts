import { MANAGER_FINANCE_TRUST_SCORES_API } from '@/app/frontend_manager/manager_finance/finance_trust_scores/config/manager_finance_trust_scores.url_config';
import { MANAGER_FINANCE_TRUST_SCORES_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_trust_scores/mocks/scenarios/manager_finance_trust_scores.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type TrustScoresMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-trust-scores-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, error: errorCode, errorCode, statusCode: status, requestId: 'msw-trust-scores-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 3 verified backend endpoints owned by
 * manager_finance/finance_trust_scores.
 */
export function createManagerFinanceTrustScoresHandlers(scenario: TrustScoresMockScenario = 'populated') {
  const base = `*${MANAGER_FINANCE_TRUST_SCORES_API.LIST}`;

  return [
    http.get(`*${MANAGER_FINANCE_TRUST_SCORES_API.EXPORT_CSV}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope({
          filename: 'manager_trust_scores.csv',
          csv: 'smartId,studentName,trustScore\nLIB-1030,Rohan Gupta,88',
          count: scenario === 'empty' ? 0 : 1,
        }),
      );
    }),

    http.get(`${base}/:smartId`, ({ params }) => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope({
          ...MANAGER_FINANCE_TRUST_SCORES_SCENARIOS.backendDomainRows[0],
          smartId: String(params.smartId),
        }),
      );
    }),

    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope(scenario === 'empty' ? [] : MANAGER_FINANCE_TRUST_SCORES_SCENARIOS.backendDomainRows),
      );
    }),
  ];
}

export const managerFinanceTrustScoresHandlers = createManagerFinanceTrustScoresHandlers('populated');
