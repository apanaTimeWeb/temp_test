import { MANAGER_SEATS_MATRIX_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/config/manager_seats_matrix.url_config';
import {
  MANAGER_SEATS_SHIFTS_LOCKERS_ALLOCATIONS_FIXTURE,
  MANAGER_SEATS_SHIFTS_LOCKERS_EMPTY_FIXTURE,
  MANAGER_SEATS_SHIFTS_LOCKERS_SEAT_MATRIX_FIXTURE,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/mocks/manager_seats_matrix_fixtures/ManagerSeatsMatrixApiFixtures';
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
      error: 'Synthetic test API error',
      errorCode: 'SYNTHETIC_TEST_ERROR',
      statusCode: 503,
      requestId: TEST_REQUEST_ID,
    }, { status: 503 });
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
      return HttpResponse.json({ success: false, message: 'Unauthorized', data: null, errorCode: 'UNAUTHORIZED', statusCode: 401, requestId: TEST_REQUEST_ID }, { status: 401 });
    }
    if (scenario === 'serverError') {
      return HttpResponse.json({ success: false, message: 'Synthetic server error', data: null, errorCode: 'INTERNAL_SERVER_ERROR', statusCode: 500, requestId: TEST_REQUEST_ID }, { status: 500 });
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
      errorCode: 'MISSING_IDEMPOTENCY_KEY',
      statusCode: 400,
      requestId: TEST_REQUEST_ID,
    }, { status: 400 });
  }
  return HttpResponse.json({ success: true, message: 'OK', data: payload, requestId: TEST_REQUEST_ID }, { status });
}

/** Scenario-aware MSW v2 handlers covering all 8 verified seats_matrix endpoints. */
export function createManagerSeatsMatrixHandlers(scenario: ManagerSeatsMatrixMswScenario = 'populated') {
  return [
    http.get(`*${MANAGER_SEATS_MATRIX_API.ALLOCATIONS}`, handleMatrixRead(scenario, MANAGER_SEATS_SHIFTS_LOCKERS_ALLOCATIONS_FIXTURE)),
    http.get(`*${MANAGER_SEATS_MATRIX_API.CANDIDATES}`, handleMatrixRead(scenario, [{ id: 'cand-1', name: 'Test Candidate', smartId: 'TST-001', phone: '9000000001', gender: 'Female', preferredShift: 'Morning' }])),
    http.get(`*${MANAGER_SEATS_MATRIX_API.SEAT_MATRIX}`, handleMatrixRead(scenario, MANAGER_SEATS_SHIFTS_LOCKERS_SEAT_MATRIX_FIXTURE)),
    http.post(`*${MANAGER_SEATS_MATRIX_API.SEAT_ALLOCATE}`, ({ request }) => handleMatrixWrite(request, 200, { id: 'seat-uuid-1', status: 'OCCUPIED' })),
    http.post(`*${MANAGER_SEATS_MATRIX_API.SEAT_SWAP}`, ({ request }) => handleMatrixWrite(request, 200, { id: 'seat-uuid-1', status: 'OCCUPIED' })),
    http.post(`*${MANAGER_SEATS_MATRIX_API.SEAT_CREATE}`, ({ request }) => handleMatrixWrite(request, 201, { id: 'seat-uuid-new', status: 'FREE' })),
    http.patch(`*/api/v1/manager/seats/matrix/:seatId/release`, ({ request, params }) => handleMatrixWrite(request, 200, { id: String(params.seatId), status: 'FREE' })),
    http.patch(`*/api/v1/manager/seats/matrix/:seatId`, ({ request, params }) => handleMatrixWrite(request, 200, { id: String(params.seatId), status: 'MAINTENANCE' })),
  ];
}

/** Read-only handlers mirror only module-owned GET URLs. */
export const managerSeatsShiftsLockersHandlers = [
  http.get(`*${MANAGER_SEATS_MATRIX_API.SEAT_MATRIX}`, ({ request }) => managerSeatsShiftsLockersTestResponse(request, MANAGER_SEATS_SHIFTS_LOCKERS_SEAT_MATRIX_FIXTURE)),
  http.get(`*${MANAGER_SEATS_MATRIX_API.ALLOCATIONS}`, ({ request }) => managerSeatsShiftsLockersTestResponse(request, MANAGER_SEATS_SHIFTS_LOCKERS_ALLOCATIONS_FIXTURE)),
];
