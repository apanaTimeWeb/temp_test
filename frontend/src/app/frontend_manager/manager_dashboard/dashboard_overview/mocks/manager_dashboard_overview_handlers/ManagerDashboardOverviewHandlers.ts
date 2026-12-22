import { MANAGER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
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

export const managerDashboardHandlers = [
  http.get(`*${MANAGER_DASHBOARD_OVERVIEW_API.OVERVIEW}`, ({ request }) => {
    const mode = new URL(request.url).searchParams.get('__testMode');
    if (mode === 'error') {
      return HttpResponse.json(
        { success: false, message: 'Server error', data: null, errorCode: 'SERVER_ERROR', statusCode: 500, requestId: TEST_REQUEST_ID },
        { status: 500 },
      );
    }
    if (mode === 'unauthorized') {
      return HttpResponse.json(
        { success: false, message: 'Unauthorized', data: null, errorCode: 'UNAUTHORIZED', statusCode: 401, requestId: TEST_REQUEST_ID },
        { status: 401 },
      );
    }
    if (mode === 'timeout') {
      return HttpResponse.json(
        { success: false, message: 'Gateway timeout', data: null, errorCode: 'NETWORK_TIMEOUT', statusCode: 504, requestId: TEST_REQUEST_ID },
        { status: 504 },
      );
    }
    return HttpResponse.json({
      success: true,
      message: 'Dashboard overview loaded.',
      data: mode === 'empty' ? EMPTY_OVERVIEW : POPULATED_OVERVIEW,
      requestId: TEST_REQUEST_ID,
    });
  }),
];
