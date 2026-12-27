import type { ManagerDashboardReportsScenarioId } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { StatusCodes } from 'http-status-codes';

const HTTP_OK = StatusCodes.OK;
const HTTP_UNAUTHORIZED = StatusCodes.UNAUTHORIZED;
const HTTP_INTERNAL_SERVER_ERROR = StatusCodes.INTERNAL_SERVER_ERROR;
const HTTP_GATEWAY_TIMEOUT = StatusCodes.GATEWAY_TIMEOUT;
const TIMEOUT_DELAY_MS = 15_000;

export const MANAGER_DASHBOARD_REPORTS_SCENARIOS: Record<
  ManagerDashboardReportsScenarioId,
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
      message: 'Reports loaded',
      data: {
        kpiCards: [{ title: 'Active Members', value: '142', icon: 'Users', trend: '+8%' }],
        occupancyData: [{ name: 'Morning', value: 84 }],
        growthData: [{ date: '2026-10', joined: 24, exited: 4 }],
        attendanceData: [{ day: 'Mon', avg: 88 }],
        absenteesChartData: [{ name: 'Morning', absences: 5 }],
        complaintsData: [{ name: 'WiFi', value: 2 }],
        absenteeRows: [],
        conversionRows: [],
        seatRows: [],
        lockerRows: [],
        maintenanceRows: [],
      },
      statusCode: HTTP_OK,
      requestId: 'req-mock-rep-001',
    },
  },
  EMPTY_DATA: {
    status: HTTP_OK,
    envelope: {
      success: true,
      message: 'No report records',
      data: {
        kpiCards: [],
        occupancyData: [],
        growthData: [],
        attendanceData: [],
        absenteesChartData: [],
        complaintsData: [],
        absenteeRows: [],
        conversionRows: [],
        seatRows: [],
        lockerRows: [],
        maintenanceRows: [],
      },
      statusCode: HTTP_OK,
      requestId: 'req-mock-rep-002',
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
      requestId: 'req-mock-rep-500',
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
      requestId: 'req-mock-rep-504',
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
      requestId: 'req-mock-rep-401',
    },
  },
} as const;
