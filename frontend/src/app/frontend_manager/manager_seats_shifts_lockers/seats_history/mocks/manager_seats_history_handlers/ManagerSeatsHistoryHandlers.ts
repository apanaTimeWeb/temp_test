import { MANAGER_SEATS_HISTORY_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/config/manager_seats_history.url_config';
import {
  MANAGER_SEATS_SHIFTS_LOCKERS_EMPTY_FIXTURE,
  MANAGER_SEATS_SHIFTS_LOCKERS_HISTORY_FIXTURE,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/mocks/manager_seats_history_fixtures/ManagerSeatsHistoryApiFixtures';
import { delay, http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-seats-shifts-lockers';

export type ManagerSeatsHistoryMswScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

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

/** Scenario-aware MSW v2 handlers for the single verified endpoint: GET /api/v1/manager/seats/history. */
export function createManagerSeatsHistoryHandlers(scenario: ManagerSeatsHistoryMswScenario = 'populated') {
  return [
    http.get(`*${MANAGER_SEATS_HISTORY_API.HISTORY}`, async () => {
      if (scenario === 'timeout') {
        await delay(500);
        return HttpResponse.error();
      }
      if (scenario === 'unauthorized') {
        return HttpResponse.json({
          success: false,
          message: 'Unauthorized',
          data: null,
          errorCode: 'UNAUTHORIZED',
          statusCode: 401,
          requestId: TEST_REQUEST_ID,
        }, { status: 401 });
      }
      if (scenario === 'serverError') {
        return HttpResponse.json({
          success: false,
          message: 'Synthetic server error',
          data: null,
          errorCode: 'INTERNAL_SERVER_ERROR',
          statusCode: 500,
          requestId: TEST_REQUEST_ID,
        }, { status: 500 });
      }
      const data = scenario === 'empty'
        ? MANAGER_SEATS_SHIFTS_LOCKERS_EMPTY_FIXTURE
        : MANAGER_SEATS_SHIFTS_LOCKERS_HISTORY_FIXTURE;
      return HttpResponse.json({
        success: true,
        message: 'OK',
        data,
        requestId: TEST_REQUEST_ID,
      });
    }),
  ];
}

/** Read-only handlers mirror only module-owned GET URLs. */
export const managerSeatsShiftsLockersHandlers = [
  http.get(`*${MANAGER_SEATS_HISTORY_API.HISTORY}`, ({ request }) => managerSeatsShiftsLockersTestResponse(request, MANAGER_SEATS_SHIFTS_LOCKERS_HISTORY_FIXTURE)),
];
