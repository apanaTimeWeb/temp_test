import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { MANAGER_NAVIGATION_NAVIGATION_API } from '@/app/frontend_manager/manager_navigation/navigation/config/manager_navigation_navigation.url_config';
import { MANAGER_NAVIGATION_NAVIGATION_SCENARIOS } from '@/app/frontend_manager/manager_navigation/navigation/mocks/scenarios/manager_navigation_navigation.scenarios';

export type NavigationMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return {
    success: true,
    message,
    data,
    requestId: 'msw-nav-req',
    statusCode: StatusCodes.OK,
  };
}

function buildErrorEnvelope(status: number, error: string, errorCode: string, message: string) {
  return HttpResponse.json(
    {
      success: false,
      message,
      data: null,
      error,
      errorCode,
      statusCode: status,
      requestId: 'msw-nav-err',
    },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 5 verified backend endpoints owned by
 * manager_navigation/navigation (notifications, mark-read, clear-all, profile, entitlements).
 */
export function createManagerNavigationNavigationHandlers(scenario: NavigationMockScenario = 'populated') {
  return [
    http.get(`*${MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_LIST}`, () => {
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_SERVER_ERROR', 'INTERNAL_ERROR', 'Internal server error');
      }
      if (scenario === 'unauthorized') {
        return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'UNAUTHORIZED', 'Unauthorized');
      }
      if (scenario === 'timeout') {
        return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'GATEWAY_TIMEOUT', 'Gateway timeout');
      }
      if (scenario === 'empty') {
        return HttpResponse.json(MANAGER_NAVIGATION_NAVIGATION_SCENARIOS.EMPTY_DATA.envelope);
      }
      return HttpResponse.json(MANAGER_NAVIGATION_NAVIGATION_SCENARIOS.ACTIVE_RECORDS.envelope);
    }),

    http.get(`*${MANAGER_NAVIGATION_NAVIGATION_API.PROFILE}`, () => {
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_SERVER_ERROR', 'INTERNAL_ERROR', 'Internal server error');
      }
      if (scenario === 'unauthorized') {
        return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'UNAUTHORIZED', 'Unauthorized');
      }
      if (scenario === 'timeout') {
        return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'GATEWAY_TIMEOUT', 'Gateway timeout');
      }
      return HttpResponse.json(
        buildEnvelope({
          userName: 'Branch Manager',
          userEmail: 'manager@example.invalid',
          libraryName: 'Central Library',
          branchLabel: 'Central Library',
          tenantId: 'tenant-1',
          branchId: 'branch-1',
          userId: 'user-1',
        }),
      );
    }),

    http.get(`*${MANAGER_NAVIGATION_NAVIGATION_API.ENTITLEMENTS}`, () => {
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_SERVER_ERROR', 'INTERNAL_ERROR', 'Internal server error');
      }
      if (scenario === 'unauthorized') {
        return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'UNAUTHORIZED', 'Unauthorized');
      }
      if (scenario === 'timeout') {
        return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'GATEWAY_TIMEOUT', 'Gateway timeout');
      }
      return HttpResponse.json(
        buildEnvelope({
          portal: 'MANAGER',
          planTier: 'Enterprise',
          subscriptionStatus: 'ACTIVE',
          subscriptionExpired: false,
          isBillingRecoveryOnly: false,
          isGracePeriod: false,
          enabledKeys: ['manager:dashboard-overview'],
          lockedKeys: [],
          hiddenKeys: [],
          decisions: {
            'manager:dashboard-overview': {
              moduleId: 'manager:dashboard-overview',
              key: 'manager:dashboard-overview',
              portal: 'MANAGER',
              parentModuleId: null,
              isCore: true,
              allowed: true,
              visibility: 'VISIBLE',
              reason: 'CORE_MODULE',
              upgradeAvailable: false,
            },
          },
          resolvedAt: '2026-12-27T08:00:00.000Z',
        }),
      );
    }),

    http.post(`*${MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_CLEAR_ALL}`, ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'VALIDATION_ERROR', 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_SERVER_ERROR', 'INTERNAL_ERROR', 'Internal server error');
      }
      if (scenario === 'unauthorized') {
        return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'UNAUTHORIZED', 'Unauthorized');
      }
      if (scenario === 'timeout') {
        return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'GATEWAY_TIMEOUT', 'Gateway timeout');
      }
      return HttpResponse.json(buildEnvelope({ cleared: true, updatedCount: 1 }));
    }),

    http.patch(`*${MANAGER_NAVIGATION_NAVIGATION_API.NOTIFICATIONS_LIST}/:id/read`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'VALIDATION_ERROR', 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') {
        return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_SERVER_ERROR', 'INTERNAL_ERROR', 'Internal server error');
      }
      if (scenario === 'unauthorized') {
        return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'UNAUTHORIZED', 'Unauthorized');
      }
      if (scenario === 'timeout') {
        return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'GATEWAY_TIMEOUT', 'Gateway timeout');
      }
      return HttpResponse.json(buildEnvelope({ id: String(params.id) }));
    }),
  ];
}

export const managerNavigationNavigationHandlers = createManagerNavigationNavigationHandlers('populated');
