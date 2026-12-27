import { MANAGER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-dashboard-overview';

const POPULATED_OVERVIEW = {
  kpiData: [{ title: 'Total Students', value: 142, trend: '+8%', icon: 'Users' }],
  seatData: [{ id: 'A-01', status: 'occupied' }],
  actionItems: [{ title: 'Fees due today', count: '4' }],
  recentAdmissions: [{ name: 'Aarav Sharma', smartId: 'LIB-101', shift: 'Morning' }],
  recentEnquiries: [{ name: 'Neha Patel', phone: '9876500001', status: 'New' }],
};

const EMPTY_OVERVIEW = {
  kpiData: [],
  seatData: [],
  actionItems: [],
  recentAdmissions: [],
  recentEnquiries: [],
};

function buildOverviewResponse(request: Request, populatedSlice: unknown, emptySlice: unknown) {
  const mode = new URL(request.url).searchParams.get('__testMode');
  if (mode === 'error') {
    return HttpResponse.json(
      {
        success: false,
        message: 'Server error',
        data: null,
        error: 'INTERNAL_SERVER_ERROR',
        errorCode: 'SERVER_ERROR',
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        requestId: TEST_REQUEST_ID,
      },
      { status: StatusCodes.INTERNAL_SERVER_ERROR },
    );
  }
  if (mode === 'unauthorized') {
    return HttpResponse.json(
      {
        success: false,
        message: 'Unauthorized',
        data: null,
        error: 'UNAUTHORIZED',
        errorCode: 'UNAUTHORIZED',
        statusCode: StatusCodes.UNAUTHORIZED,
        requestId: TEST_REQUEST_ID,
      },
      { status: StatusCodes.UNAUTHORIZED },
    );
  }
  if (mode === 'timeout') {
    return HttpResponse.json(
      {
        success: false,
        message: 'Gateway timeout',
        data: null,
        error: 'GATEWAY_TIMEOUT',
        errorCode: 'NETWORK_TIMEOUT',
        statusCode: StatusCodes.GATEWAY_TIMEOUT,
        requestId: TEST_REQUEST_ID,
      },
      { status: StatusCodes.GATEWAY_TIMEOUT },
    );
  }
  return HttpResponse.json({
    success: true,
    message: 'Dashboard overview loaded.',
    data: mode === 'empty' ? emptySlice : populatedSlice,
    requestId: TEST_REQUEST_ID,
    statusCode: StatusCodes.OK,
  });
}

export const managerDashboardHandlers = [
  http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW}`, ({ request }) =>
    buildOverviewResponse(request, POPULATED_OVERVIEW, EMPTY_OVERVIEW),
  ),
  http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.KPIS}`, ({ request }) =>
    buildOverviewResponse(
      request,
      { ...EMPTY_OVERVIEW, kpiData: POPULATED_OVERVIEW.kpiData, actionItems: POPULATED_OVERVIEW.actionItems },
      EMPTY_OVERVIEW,
    ),
  ),
  http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.RECENT_ACTIVITY}`, ({ request }) =>
    buildOverviewResponse(
      request,
      { ...EMPTY_OVERVIEW, recentAdmissions: POPULATED_OVERVIEW.recentAdmissions, recentEnquiries: POPULATED_OVERVIEW.recentEnquiries },
      EMPTY_OVERVIEW,
    ),
  ),
  http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.OCCUPANCY}`, ({ request }) =>
    buildOverviewResponse(request, { ...EMPTY_OVERVIEW, seatData: POPULATED_OVERVIEW.seatData }, EMPTY_OVERVIEW),
  ),
  http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.QUICK_STATS}`, ({ request }) =>
    buildOverviewResponse(
      request,
      { ...EMPTY_OVERVIEW, kpiData: POPULATED_OVERVIEW.kpiData, actionItems: POPULATED_OVERVIEW.actionItems },
      EMPTY_OVERVIEW,
    ),
  ),
];
