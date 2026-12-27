import { MANAGER_SEATS_MATRIX_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/config/manager_seats_matrix.url_config';
import {
  MANAGER_SEATS_SHIFTS_LOCKERS_ALLOCATIONS_FIXTURE,
  MANAGER_SEATS_SHIFTS_LOCKERS_EMPTY_FIXTURE,
  MANAGER_SEATS_SHIFTS_LOCKERS_SEAT_MATRIX_FIXTURE,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/mocks/manager_seats_matrix_fixtures/ManagerSeatsMatrixApiFixtures';
import { StatusCodes } from 'http-status-codes';
import { delay, http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-seats-shifts-lockers';

export type ManagerSeatsMatrixMswScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

export function managerSeatsShiftsLockersTestResponse(request: Request, populated: Record<string, unknown>[]) {
  const mode = new URL(request.url).searchParams.get('__testMode');
  if (mode === 'error') {
    return HttpResponse.json({
      success: false,
      message: 'Synthetic test API error',
      data: null,
      error: 'SYNTHETIC_TEST_ERROR',
      errorCode: 'SYNTHETIC_TEST_ERROR',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: TEST_REQUEST_ID,
    }, { status: StatusCodes.SERVICE_UNAVAILABLE });
  }
  return HttpResponse.json(mode === 'empty' ? MANAGER_SEATS_SHIFTS_LOCKERS_EMPTY_FIXTURE : populated);
}

function handleMatrixRead(scenario: ManagerSeatsMatrixMswScenario, data: unknown[]) {
  return async () => {
    if (scenario === 'timeout') {
      await delay(500);
      return HttpResponse.error();
    }
    if (scenario === 'unauthorized') {
      return HttpResponse.json({ success: false, message: 'Unauthorized', data: null, error: 'UNAUTHORIZED', errorCode: 'UNAUTHORIZED', statusCode: StatusCodes.UNAUTHORIZED, requestId: TEST_REQUEST_ID }, { status: StatusCodes.UNAUTHORIZED });
    }
    if (scenario === 'serverError') {
      return HttpResponse.json({ success: false, message: 'Synthetic server error', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'INTERNAL_SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: TEST_REQUEST_ID }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
    }
    return HttpResponse.json({
      success: true,
      message: 'OK',
      data: scenario === 'empty' ? MANAGER_SEATS_SHIFTS_LOCKERS_EMPTY_FIXTURE : data,
      requestId: TEST_REQUEST_ID,
    });
  };
}

function handleMatrixWrite(request: Request, status: number, payload: Record<string, unknown>) {
  const idemKey = request.headers.get('Idempotency-Key');
  if (!idemKey || !idemKey.trim()) {
    return HttpResponse.json({
      success: false,
      message: 'Missing Idempotency-Key header',
      data: null,
      error: 'MISSING_IDEMPOTENCY_KEY',
      errorCode: 'MISSING_IDEMPOTENCY_KEY',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: TEST_REQUEST_ID,
    }, { status: StatusCodes.BAD_REQUEST });
  }
  return HttpResponse.json({ success: true, message: 'OK', data: payload, requestId: TEST_REQUEST_ID }, { status });
}

/** Scenario-aware MSW v2 handlers covering all 10 verified seats_matrix endpoints. */
export function createManagerSeatsMatrixHandlers(scenario: ManagerSeatsMatrixMswScenario = 'populated') {
  return [
    http.get(`*${MANAGER_SEATS_MATRIX_API.ALLOCATIONS}`, handleMatrixRead(scenario, MANAGER_SEATS_SHIFTS_LOCKERS_ALLOCATIONS_FIXTURE)),
    http.get(`*${MANAGER_SEATS_MATRIX_API.CANDIDATES}`, handleMatrixRead(scenario, [{ id: 'cand-1', name: 'Test Candidate', smartId: 'TST-001', phone: '9000000001', gender: 'Female', preferredShift: 'Morning' }])),
    http.get(`*${MANAGER_SEATS_MATRIX_API.SHIFTS}`, handleMatrixRead(scenario, [{ id: 'shift-1', name: 'Morning Shift', startTime: '06:00', endTime: '12:00', monthlyPriceMinor: 80000 }])),
    http.get(`*/api/v1/manager/seats/matrix/:seatId/history`, handleMatrixRead(scenario, [])),
    http.get(`*${MANAGER_SEATS_MATRIX_API.SEAT_MATRIX}`, handleMatrixRead(scenario, MANAGER_SEATS_SHIFTS_LOCKERS_SEAT_MATRIX_FIXTURE)),
    http.post(`*${MANAGER_SEATS_MATRIX_API.SEAT_ALLOCATE}`, ({ request }) => handleMatrixWrite(request, StatusCodes.OK, { id: 'seat-uuid-1', status: 'OCCUPIED' })),
    http.post(`*${MANAGER_SEATS_MATRIX_API.SEAT_SWAP}`, ({ request }) => handleMatrixWrite(request, StatusCodes.OK, { id: 'seat-uuid-1', status: 'OCCUPIED' })),
    http.post(`*${MANAGER_SEATS_MATRIX_API.SEAT_CREATE}`, ({ request }) => handleMatrixWrite(request, StatusCodes.CREATED, { id: 'seat-uuid-new', status: 'FREE' })),
    http.patch(`*/api/v1/manager/seats/matrix/:seatId/release`, ({ request, params }) => handleMatrixWrite(request, StatusCodes.OK, { id: String(params.seatId), status: 'FREE' })),
    http.patch(`*/api/v1/manager/seats/matrix/:seatId`, ({ request, params }) => handleMatrixWrite(request, StatusCodes.OK, { id: String(params.seatId), status: 'MAINTENANCE' })),
  ];
}

/** Read-only handlers mirror only module-owned GET URLs. */
export const managerSeatsShiftsLockersHandlers = [
  http.get(`*${MANAGER_SEATS_MATRIX_API.SEAT_MATRIX}`, ({ request }) => managerSeatsShiftsLockersTestResponse(request, MANAGER_SEATS_SHIFTS_LOCKERS_SEAT_MATRIX_FIXTURE)),
  http.get(`*${MANAGER_SEATS_MATRIX_API.ALLOCATIONS}`, ({ request }) => managerSeatsShiftsLockersTestResponse(request, MANAGER_SEATS_SHIFTS_LOCKERS_ALLOCATIONS_FIXTURE)),
];
