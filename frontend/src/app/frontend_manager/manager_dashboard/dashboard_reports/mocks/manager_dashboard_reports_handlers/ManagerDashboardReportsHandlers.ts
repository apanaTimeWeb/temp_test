import { MANAGER_DASHBOARD_REPORTS_API } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/config/manager_dashboard_reports.url_config';
import { MANAGER_DASHBOARD_REPORTS_SCENARIOS } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/mocks/scenarios/manager_dashboard_reports.scenarios';
import { http, HttpResponse } from 'msw';

export const managerReportsHandlers = [
  http.get(`*${MANAGER_DASHBOARD_REPORTS_API.REPORTS}`, ({ request }) => {
    const mode = new URL(request.url).searchParams.get('__testMode');
    if (mode === 'empty') {
      const scenario = MANAGER_DASHBOARD_REPORTS_SCENARIOS.EMPTY_DATA;
      return HttpResponse.json(scenario.envelope, { status: scenario.status });
    }
    if (mode === 'error') {
      const scenario = MANAGER_DASHBOARD_REPORTS_SCENARIOS.SERVER_500_ERROR;
      return HttpResponse.json(scenario.envelope, { status: scenario.status });
    }
    if (mode === 'unauthorized') {
      const scenario = MANAGER_DASHBOARD_REPORTS_SCENARIOS.UNAUTHORIZED_401;
      return HttpResponse.json(scenario.envelope, { status: scenario.status });
    }
    if (mode === 'timeout') {
      const scenario = MANAGER_DASHBOARD_REPORTS_SCENARIOS.NETWORK_TIMEOUT;
      return HttpResponse.json(scenario.envelope, { status: scenario.status });
    }
    const scenario = MANAGER_DASHBOARD_REPORTS_SCENARIOS.ACTIVE_RECORDS;
    return HttpResponse.json(scenario.envelope, { status: scenario.status });
  }),
];
