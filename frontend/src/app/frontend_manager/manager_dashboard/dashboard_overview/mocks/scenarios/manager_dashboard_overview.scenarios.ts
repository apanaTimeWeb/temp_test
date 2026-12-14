import type { ManagerDashboardOverviewScenarioId } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';

const HTTP_OK = 200;
const HTTP_UNAUTHORIZED = 401;
const HTTP_INTERNAL_SERVER_ERROR = 500;
const HTTP_GATEWAY_TIMEOUT = 504;
const TIMEOUT_DELAY_MS = 15_000;

export const MANAGER_DASHBOARD_OVERVIEW_SCENARIOS: Record<
  ManagerDashboardOverviewScenarioId,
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
      message: 'Dashboard overview loaded',
      data: {
        kpiData: [
          { title: 'Total Students', value: 142, trend: '+8%', icon: 'Users' },
          { title: 'Attendance Today', value: 89, trend: '+5%', icon: 'CalendarCheck' },
        ],
        seatData: [{ id: 'A-01', status: 'occupied' }],
        actionItems: [{ title: 'Fees due today', count: '4' }],
        recentAdmissions: [{ name: 'Aarav Sharma', smartId: 'LIB-101', shift: 'Morning' }],
        recentEnquiries: [{ name: 'Neha Patel', phone: '9876543210', status: 'New' }],
      },
      statusCode: HTTP_OK,
      requestId: 'req-mock-dash-001',
    },
  },
  EMPTY_DATA: {
    status: HTTP_OK,
    envelope: {
      success: true,
      message: 'No dashboard records',
      data: {
        kpiData: [],
        seatData: [],
        actionItems: [],
        recentAdmissions: [],
        recentEnquiries: [],
      },
      statusCode: HTTP_OK,
      requestId: 'req-mock-dash-002',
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
      requestId: 'req-mock-dash-500',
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
      requestId: 'req-mock-dash-504',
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
      requestId: 'req-mock-dash-401',
    },
  },
} as const;
