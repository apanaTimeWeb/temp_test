/**
 * Canonical transport-level mock scenario registry for Admin Dashboard Reports.
 *
 * Pass a real module-local populated fixture as `activeRecords`; the registry does not invent
 * business records, endpoints, permission rules, or DTOs. The returned values are scenario
 * descriptors/envelopes for a module-owned test adapter. They are not wired to production APIs.
 */
import { ADMIN_DASHBOARD_REPORTS_HTTP_STATUS } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import {
  ADMIN_DASHBOARD_REPORTS_SCENARIO_NAMES,
  type AdminDashboardReportsAnalyticsScenario,
  type AdminDashboardReportsScenarioName,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';

export { ADMIN_DASHBOARD_REPORTS_SCENARIO_NAMES };
export type { AdminDashboardReportsScenarioName, AdminDashboardReportsAnalyticsScenario };
export const AdminDashboardReportsAnalyticsScenarios = ADMIN_DASHBOARD_REPORTS_SCENARIO_NAMES;

export const createAdminDashboardReportsScenarioCatalog = (activeRecords: unknown) => ({
  ACTIVE_RECORDS: {
    kind: 'http-response',
    status: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.OK,
    envelope: {
      success: true,
      message: 'Module-local populated fixture.',
      data: activeRecords,
      requestId: 'mock-active-records',
    },
  },
  EMPTY_DATA: {
    kind: 'http-response',
    status: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.OK,
    envelope: {
      success: true,
      message: 'No records returned by the empty-result scenario.',
      data: [],
      requestId: 'mock-empty-data',
    },
  },
  SERVER_500_ERROR: {
    kind: 'http-response',
    status: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    envelope: {
      success: false,
      message: 'Simulated internal server error.',
      data: null,
      errorCode: 'ERR_INTERNAL_500',
      statusCode: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.INTERNAL_SERVER_ERROR,
      requestId: 'mock-server-500',
    },
  },
  NETWORK_TIMEOUT: {
    kind: 'delayed-http-response',
    delayMs: 15000,
    status: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.GATEWAY_TIMEOUT,
    envelope: {
      success: false,
      message: 'Simulated request timeout.',
      data: null,
      errorCode: 'ERR_TIMEOUT',
      statusCode: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.GATEWAY_TIMEOUT,
      requestId: 'mock-network-timeout',
    },
  },
  UNAUTHORIZED_401: {
    kind: 'http-response',
    status: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.UNAUTHORIZED,
    envelope: {
      success: false,
      message: 'Simulated unauthenticated request.',
      data: null,
      errorCode: 'ERR_UNAUTHORIZED',
      statusCode: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.UNAUTHORIZED,
      requestId: 'mock-unauthorized-401',
    },
  },
  FORBIDDEN_403: {
    kind: 'http-response',
    status: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.FORBIDDEN,
    envelope: {
      success: false,
      message: 'Simulated authenticated request without permission.',
      data: null,
      errorCode: 'ERR_FORBIDDEN',
      statusCode: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.FORBIDDEN,
      requestId: 'mock-forbidden-403',
    },
  },
  NETWORK_ERROR: {
    kind: 'transport-error',
    transport: 'fetch-rejection',
    message: 'Simulated network failure without an HTTP response.',
  },
  INVALID_RESPONSE: {
    kind: 'malformed-success-envelope',
    status: ADMIN_DASHBOARD_REPORTS_HTTP_STATUS.OK,
    envelope: {
      success: true,
      message: 'Deliberately malformed response: required data and requestId are absent.',
    },
  },
} as const);
