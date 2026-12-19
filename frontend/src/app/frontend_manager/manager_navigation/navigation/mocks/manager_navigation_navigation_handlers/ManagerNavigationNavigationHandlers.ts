import { MANAGER_NAVIGATION_NAVIGATION_API } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import { MANAGER_NAVIGATION_NAVIGATION_SCENARIOS } from '@/app/frontend_manager/manager_navigation/navigation/mocks/scenarios/manager_navigation_navigation.scenarios';
import { http, HttpResponse } from 'msw';

export type NavigationMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-nav-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode: status, requestId: 'msw-nav-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 4 verified backend endpoints owned by
 * manager_navigation/navigation.
 */
export function createManagerNavigationNavigationHandlers(scenario: NavigationMockScenario = 'populated') {
  return [
    http.get(`*${MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_LIST}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      if (scenario === 'empty') return HttpResponse.json(MANAGER_NAVIGATION_NAVIGATION_SCENARIOS.EMPTY_DATA.envelope);
      return HttpResponse.json(MANAGER_NAVIGATION_NAVIGATION_SCENARIOS.ACTIVE_RECORDS.envelope);
    }),

    http.get(`*${MANAGER_NAVIGATION_NAVIGATION_API.PROFILE}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope({
          userName: 'Branch Manager',
          userEmail: 'manager@example.invalid',
          branchLabel: 'Central Library',
          tenantId: 'tenant-1',
          branchId: 'branch-1',
          userId: 'user-1',
        }),
      );
    }),

    http.post(`*${MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_CLEAR_ALL}`, ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope({ cleared: true, updatedCount: 1 }));
    }),

    http.patch(`*${MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_LIST}/:id/read`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope({ id: String(params.id) }));
    }),
  ];
}

export const managerNavigationNavigationHandlers = createManagerNavigationNavigationHandlers('populated');
