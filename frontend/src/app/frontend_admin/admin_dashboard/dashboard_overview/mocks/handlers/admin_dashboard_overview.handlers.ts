// RESPONSIBILITY: Module-owned MSW v2 handlers for admin_dashboard/dashboard_overview supporting scenario toggles and filters.
import { ADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import {
  ADMIN_DASHBOARD_OVERVIEW_SCENARIOS,
  type AdminDashboardOverviewScenarioKey,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/mocks/scenarios/admin_dashboard_overview.scenarios';
import { delay, http, HttpResponse } from 'msw';

export function createAdminDashboardOverviewHandlers(
  scenario: AdminDashboardOverviewScenarioKey = 'ACTIVE_RECORDS',
) {
  const config = ADMIN_DASHBOARD_OVERVIEW_SCENARIOS[scenario];

  return [
    http.get(ADMIN_DASHBOARD_OVERVIEW_API.GET, async ({ request }) => {
      if (config.delayMs > 0) await delay(config.delayMs);
      if ('errorEnvelope' in config) {
        return HttpResponse.json(config.errorEnvelope, { status: config.status });
      }
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branchId');
      const range = url.searchParams.get('range');
      const factor = range === 'today' ? 0.1 : range === 'this_week' ? 0.35 : 1;
      const baseRevenue = Number(config.overviewEnvelope.data.monthlyRevenueMinor ?? 0);
      return HttpResponse.json(
        {
          ...config.overviewEnvelope,
          data: {
            ...config.overviewEnvelope.data,
            ...(branchId ? { operatingBranches: Math.min(1, config.overviewEnvelope.data.operatingBranches ?? 0), activeMembers: Math.max(0, Math.round((config.overviewEnvelope.data.activeMembers ?? 0) * 0.25)) } : {}),
            monthlyRevenueMinor: String(Math.round(baseRevenue * factor)),
          },
        },
        { status: config.status },
      );
    }),

    http.get(ADMIN_DASHBOARD_OVERVIEW_API.BRANCH_SUMMARY, async ({ request }) => {
      if (config.delayMs > 0) await delay(config.delayMs);
      if ('errorEnvelope' in config) {
        return HttpResponse.json(config.errorEnvelope, { status: config.status });
      }
      const url = new URL(request.url);
      const branchId = url.searchParams.get('branchId');
      const allRows = config.leaderboardEnvelope.data.branchSummary ?? [];
      const filtered = branchId ? allRows.filter((row) => row.branchId === branchId) : allRows;
      return HttpResponse.json(
        {
          ...config.leaderboardEnvelope,
          data: {
            ...config.leaderboardEnvelope.data,
            branchSummary: filtered,
          },
        },
        { status: config.status },
      );
    }),
  ];
}

export const adminDashboardOverviewHandlers = createAdminDashboardOverviewHandlers('ACTIVE_RECORDS');
