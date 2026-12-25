// RESPONSIBILITY: Canonical MSW scenario registry with byte-for-byte ApiResponse<T> envelope symmetry.
import { ADMIN_DASHBOARD_HTTP_STATUS } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import {
  MOCK_ADMIN_DASHBOARD_OVERVIEW_DATA,
  MOCK_BRANCH_SUMMARY_TIER_1_SMALL,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/mocks/fixtures/admin_dashboard_overview.fixtures';

export type AdminDashboardOverviewScenarioKey =
  | 'ACTIVE_RECORDS'
  | 'EMPTY_DATA'
  | 'SERVER_500_ERROR'
  | 'NETWORK_TIMEOUT'
  | 'UNAUTHORIZED_401'
  | 'FORBIDDEN_403';

export const ADMIN_DASHBOARD_OVERVIEW_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: ADMIN_DASHBOARD_HTTP_STATUS.OK,
    delayMs: 0,
    overviewEnvelope: {
      success: true as const,
      message: 'ADMIN.DASHBOARD_OVERVIEW_RETRIEVED',
      data: MOCK_ADMIN_DASHBOARD_OVERVIEW_DATA,
      requestId: 'req-mock-dashboard-overview-active',
      statusCode: ADMIN_DASHBOARD_HTTP_STATUS.OK,
    },
    leaderboardEnvelope: {
      success: true as const,
      message: 'ADMIN.DASHBOARD_BRANCH_SUMMARY_RETRIEVED',
      data: MOCK_BRANCH_SUMMARY_TIER_1_SMALL,
      requestId: 'req-mock-branch-summary-active',
      statusCode: ADMIN_DASHBOARD_HTTP_STATUS.OK,
    },
  },
  EMPTY_DATA: {
    status: ADMIN_DASHBOARD_HTTP_STATUS.OK,
    delayMs: 0,
    overviewEnvelope: {
      success: true as const,
      message: 'ADMIN.DASHBOARD_OVERVIEW_RETRIEVED',
      data: {
        activeMembers: 0,
        operatingBranches: 0,
        totalMembers: 0,
        expiringMembers: 0,
        occupiedSeats: 0,
        totalSeats: 0,
        totalLockers: 0,
        occupiedLockers: 0,
        monthlyRevenueMinor: '0',
        monthlyExpenseMinor: '0',
        pendingDuesMinor: '0',
        openComplaints: 0,
        openEnquiries: 0,
        unreadNotifications: 0,
        currency: 'INR',
      },
      requestId: 'req-mock-dashboard-overview-empty',
      statusCode: ADMIN_DASHBOARD_HTTP_STATUS.OK,
    },
    leaderboardEnvelope: {
      success: true as const,
      message: 'ADMIN.DASHBOARD_BRANCH_SUMMARY_RETRIEVED',
      data: { currency: 'INR', branchSummary: [] },
      requestId: 'req-mock-branch-summary-empty',
      statusCode: ADMIN_DASHBOARD_HTTP_STATUS.OK,
    },
  },
  SERVER_500_ERROR: {
    status: ADMIN_DASHBOARD_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    delayMs: 0,
    errorEnvelope: {
      success: false as const,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'DASHBOARD.OVERVIEW.INTERNAL_ERROR',
      statusCode: ADMIN_DASHBOARD_HTTP_STATUS.INTERNAL_SERVER_ERROR,
      requestId: 'req-mock-dashboard-500',
    },
  },
  NETWORK_TIMEOUT: {
    status: ADMIN_DASHBOARD_HTTP_STATUS.GATEWAY_TIMEOUT,
    delayMs: 15000,
    errorEnvelope: {
      success: false as const,
      message: 'Gateway timeout',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'DASHBOARD.OVERVIEW.TIMEOUT',
      statusCode: ADMIN_DASHBOARD_HTTP_STATUS.GATEWAY_TIMEOUT,
      requestId: 'req-mock-dashboard-504',
    },
  },
  UNAUTHORIZED_401: {
    status: ADMIN_DASHBOARD_HTTP_STATUS.UNAUTHORIZED,
    delayMs: 0,
    errorEnvelope: {
      success: false as const,
      message: 'Authentication required',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.UNAUTHORIZED',
      statusCode: ADMIN_DASHBOARD_HTTP_STATUS.UNAUTHORIZED,
      requestId: 'req-mock-dashboard-401',
    },
  },
  FORBIDDEN_403: {
    status: ADMIN_DASHBOARD_HTTP_STATUS.FORBIDDEN,
    delayMs: 0,
    errorEnvelope: {
      success: false as const,
      message: 'Access denied',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.FORBIDDEN',
      statusCode: ADMIN_DASHBOARD_HTTP_STATUS.FORBIDDEN,
      requestId: 'req-mock-dashboard-403',
    },
  },
} as const;
