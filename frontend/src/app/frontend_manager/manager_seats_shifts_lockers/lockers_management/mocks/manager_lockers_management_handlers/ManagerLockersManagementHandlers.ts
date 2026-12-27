import { StatusCodes } from 'http-status-codes';
import { MANAGER_LOCKERS_MANAGEMENT_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/config/manager_lockers_management.url_config';
import {
  MANAGER_SEATS_SHIFTS_LOCKERS_EMPTY_FIXTURE,
  MANAGER_SEATS_SHIFTS_LOCKERS_LOCKERS_FIXTURE,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/mocks/manager_lockers_management_fixtures/ManagerLockersManagementApiFixtures';
import { http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-lockers-management';

export type LockersMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: TEST_REQUEST_ID };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, error: errorCode, errorCode, statusCode: status, requestId: TEST_REQUEST_ID },
    { status },
  );
}

export function managerSeatsShiftsLockersTestResponse(request: Request, populated: Record<string, unknown>[]) {
  const mode = new URL(request.url).searchParams.get('__testMode');
  if (mode === 'error') {
    return buildErrorEnvelope(StatusCodes.SERVICE_UNAVAILABLE, 'SYNTHETIC_TEST_ERROR', 'Synthetic test API error');
  }
  return HttpResponse.json(mode === 'empty' ? MANAGER_SEATS_SHIFTS_LOCKERS_EMPTY_FIXTURE : populated);
}

/** Legacy single GET handler kept compatible with ManagerLockersManagementHandlers.test.ts. */
export const managerSeatsShiftsLockersHandlers = [
  http.get(`*${MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS}`, ({ request }) =>
    managerSeatsShiftsLockersTestResponse(request, MANAGER_SEATS_SHIFTS_LOCKERS_LOCKERS_FIXTURE),
  ),
];

/**
 * Full MSW v2 handler factory covering all 7 verified backend endpoints owned by
 * manager_seats_shifts_lockers/lockers_management.
 */
export function createManagerLockersManagementHandlers(scenario: LockersMockScenario = 'populated') {
  const base = `*${MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS}`;
  const sampleLocker = MANAGER_SEATS_SHIFTS_LOCKERS_LOCKERS_FIXTURE[0];

  return [
    http.get(`*${MANAGER_LOCKERS_MANAGEMENT_API.POLICY}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope(
          scenario === 'empty'
            ? null
            : {
                id: '33333333-3333-4333-8333-333333333333',
                branchId: null,
                source: 'library' as const,
                monthlyRentMinor: 10000,
                securityDepositMinor: 50000,
                lostKeyFeeMinor: 15000,
                lateFeePerDayMinor: 5000,
                currency: 'INR',
              },
        ),
      );
    }),

    http.get(`*${MANAGER_LOCKERS_MANAGEMENT_API.MEMBER_OPTIONS}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope(
          scenario === 'empty'
            ? []
            : [{ id: '22222222-2222-4222-8222-222222222222', smartId: 'SM-101', name: 'Riya', exam: 'UPSC', plan: 'Morning' }],
        ),
      );
    }),

    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_SEATS_SHIFTS_LOCKERS_LOCKERS_FIXTURE));
    }),

    http.post(base, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      const body = (await request.clone().json()) as { lockerCode: string };
      return HttpResponse.json(buildEnvelope({ ...sampleLocker, id: body.lockerCode, status: 'FREE' }, 'Created'), { status: StatusCodes.CREATED });
    }),

    http.post(`${base}/:lockerId/allot`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      await request.clone().json();
      return HttpResponse.json(buildEnvelope({ ...sampleLocker, id: String(params.lockerId), status: 'OCCUPIED' }));
    }),

    http.patch(`${base}/:lockerId/release`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope({ ...sampleLocker, id: String(params.lockerId), status: 'FREE' }));
    }),

    http.patch(`${base}/:lockerId/report-lost-key`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      await request.clone().json();
      return HttpResponse.json(
        buildEnvelope({ ...sampleLocker, id: String(params.lockerId), status: 'MAINTENANCE', lostKeyReported: true }),
      );
    }),
  ];
}
