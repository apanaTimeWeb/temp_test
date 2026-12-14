import type { ManagerNavigationNavigationScenarioId } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';

const HTTP_OK = 200;
const HTTP_UNAUTHORIZED = 401;
const HTTP_INTERNAL_SERVER_ERROR = 500;
const HTTP_GATEWAY_TIMEOUT = 504;
const TIMEOUT_DELAY_MS = 15_000;

export const MANAGER_NAVIGATION_NAVIGATION_SCENARIOS: Record<
  ManagerNavigationNavigationScenarioId,
  {
    status: number;
    delayMs?: number;
    envelope: {
      success: boolean;
      message: string;
      data: unknown;
      error?: string;
      errorCode?: string;
      statusCode: number;
      requestId: string;
    };
  }
> = {
  ACTIVE_RECORDS: {
    status: HTTP_OK,
    envelope: {
      success: true,
      message: 'Notifications fetched',
      data: [
        {
          id: 'mgr-notif-1',
          title: 'Desk Admission Approval',
          message: 'New student admission registered for Desk #22 (Morning Shift).',
          createdAt: '15m ago',
          category: 'Members',
          priority: 'high',
          isRead: false,
          branchName: 'Central Library',
        },
      ],
      statusCode: HTTP_OK,
      requestId: 'req-mock-nav-001',
    },
  },
  EMPTY_DATA: {
    status: HTTP_OK,
    envelope: {
      success: true,
      message: 'No notifications',
      data: [],
      statusCode: HTTP_OK,
      requestId: 'req-mock-nav-002',
    },
  },
  SERVER_500_ERROR: {
    status: HTTP_INTERNAL_SERVER_ERROR,
    envelope: {
      success: false,
      message: 'Internal server error occurred',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'ERR_INTERNAL_500',
      statusCode: HTTP_INTERNAL_SERVER_ERROR,
      requestId: 'req-mock-nav-500',
    },
  },
  NETWORK_TIMEOUT: {
    status: HTTP_GATEWAY_TIMEOUT,
    delayMs: TIMEOUT_DELAY_MS,
    envelope: {
      success: false,
      message: 'Gateway timeout',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'ERR_TIMEOUT',
      statusCode: HTTP_GATEWAY_TIMEOUT,
      requestId: 'req-mock-nav-504',
    },
  },
  UNAUTHORIZED_401: {
    status: HTTP_UNAUTHORIZED,
    envelope: {
      success: false,
      message: 'Session expired',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'ERR_UNAUTHORIZED',
      statusCode: HTTP_UNAUTHORIZED,
      requestId: 'req-mock-nav-401',
    },
  },
} as const;
