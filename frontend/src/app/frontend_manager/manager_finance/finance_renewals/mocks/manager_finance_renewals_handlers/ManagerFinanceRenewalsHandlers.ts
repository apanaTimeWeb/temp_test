import { MANAGER_FINANCE_RENEWALS_API } from '@/app/frontend_manager/manager_finance/finance_renewals/config/manager_finance_renewals.url_config';
import { MANAGER_FINANCE_RENEWALS_SCENARIOS } from '@/app/frontend_manager/manager_finance/finance_renewals/mocks/scenarios/manager_finance_renewals.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type RenewalsMockScenario =
  | 'populated'
  | 'empty'
  | 'serverError'
  | 'unauthorized'
  | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return {
    success: true,
    message,
    data,
    requestId: 'msw-renewals-req',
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
      requestId: 'msw-renewals-err',
    },
    { status },
  );
}

function scenarioError(scenario: RenewalsMockScenario) {
  if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
  if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
  if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
  return null;
}

/**
 * MSW v2 handlers covering all 10 verified backend endpoints owned by
 * manager_finance/finance_renewals.
 */
export function createManagerFinanceRenewalsHandlers(
  scenario: RenewalsMockScenario = 'populated',
) {
  const base = `*${MANAGER_FINANCE_RENEWALS_API.LIST}`;

  return [
    http.get(base, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      const rows = scenario === 'empty' ? [] : MANAGER_FINANCE_RENEWALS_SCENARIOS.backendDomainShape;
      return HttpResponse.json(buildEnvelope(rows));
    }),

    http.get(`*${MANAGER_FINANCE_RENEWALS_API.EXPORT_CSV}`, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(
        buildEnvelope({
          filename: 'manager_renewals.csv',
          csv: scenario === 'empty' ? 'id,name\n' : 'id,name\nmem-3,Rohan Gupta\n',
          count: scenario === 'empty' ? 0 : 1,
        }),
      );
    }),

    http.get(`${base}/linked-fine/:fineId`, ({ params }) => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ id: String(params.fineId), fineType: 'LATE_FEE', remainingMinor: 10000, currency: 'INR', status: 'PENDING' }));
    }),

    http.get(`*${MANAGER_FINANCE_RENEWALS_API.PLANS}`, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : [{ id: '11111111-1111-4111-8111-111111111111', name: 'Monthly', durationDays: 30, priceMinor: 120000, currency: 'INR' }]));
    }),

    http.post(`${base}/:id/renew`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      const body = (await request.clone().json()) as { amountPaidMinor: number };
      return HttpResponse.json(
        buildEnvelope({
          memberId: String(params.id),
          newExpiryDate: '2026-05-18',
          receiptNumber: 'RCP-MSW-201',
          amountPaidMinor: body.amountPaidMinor,
          dueFeeMinor: 0,
          status: 'ACTIVE',
        }),
      );
    }),

    http.post(`*${MANAGER_FINANCE_RENEWALS_API.AUTO_RELEASE_SEATS}`, ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ releasedCount: 2, releasedIds: ['mem-1', 'mem-2'] }));
    }),

    http.post(`${base}/:id/release-seat`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ releasedCount: 1, releasedIds: [String(params.id)] }));
    }),

    http.post(`${base}/:id/reminder`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ memberId: String(params.id), sent: true }));
    }),

    http.post(`*${MANAGER_FINANCE_RENEWALS_API.IMPORT_CSV}`, ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ importedCount: 1, failedCount: 0, errors: [] }));
    }),

    http.post(`*${MANAGER_FINANCE_RENEWALS_API.BULK_NOTIFY}`, ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ queuedCount: 1, skippedCount: 0 }));
    }),
  ];
}

export const managerFinanceRenewalsHandlers = createManagerFinanceRenewalsHandlers('populated');
