// RESPONSIBILITY: Fetch, filter, and expose session-scoped KPI and activity view models for Superadmin Dashboard Overview.
// DATA FLOW: API (fetchSuperadminDashboardOverview) -> TanStack Query -> useSuperadminDashboardOverview -> SuperadminDashboardOverviewMain.
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { getCurrentUser } from '@/lib/auth';
import { fetchSuperadminDashboardOverview } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api';
import {
  SUPERADMIN_DASHBOARD_OVERVIEW_QUERY_KEYS,
  type DashboardOverviewQueryScope,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.query_keys';
import {
  SUPERADMIN_DASHBOARD_DEFAULT_INFRA_HEALTH,
  SUPERADMIN_DASHBOARD_INITIAL_FILTERS,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/constants/SuperadminDashboardOverviewStaticConstants';
import {
  buildDashboardFilterOptions,
  buildDashboardOverviewKpis,
  filterDashboardOverviewData,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewSelectors';
import type {
  SuperadminDashboardFilterState,
  SuperadminDashboardOverviewLivePayload,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';

function readSessionScope(): DashboardOverviewQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function useSuperadminDashboardOverview() {
  const locale = useLocale();
  const scope = useMemo(() => readSessionScope(), []);
  const [filters, setFilters] = useState<SuperadminDashboardFilterState>(SUPERADMIN_DASHBOARD_INITIAL_FILTERS);

  const { data: overviewEnvelope, isFetching, isError, refetch } = useQuery({
    queryKey: SUPERADMIN_DASHBOARD_OVERVIEW_QUERY_KEYS.scopedOverview(scope, filters.timeRange),
    queryFn: async () => {
      const res = await fetchSuperadminDashboardOverview(filters.timeRange);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load dashboard telemetry');
      }
      return res;
    },
  });

  const liveData = useMemo(
    () =>
      ((overviewEnvelope as { data?: SuperadminDashboardOverviewLivePayload } | undefined)?.data ??
        overviewEnvelope ??
        {}) as SuperadminDashboardOverviewLivePayload,
    [overviewEnvelope],
  );

  const activeKpis = useMemo(() => buildDashboardOverviewKpis(liveData, locale), [liveData, locale]);
  const options = useMemo(() => buildDashboardFilterOptions(liveData), [liveData]);
  const filtered = useMemo(() => filterDashboardOverviewData(liveData, filters), [liveData, filters]);

  return {
    filters,
    setFilters,
    liveData,
    infraHealth: liveData.infraHealth ?? SUPERADMIN_DASHBOARD_DEFAULT_INFRA_HEALTH,
    activeKpis,
    ...filtered,
    ...options,
    hasQueryError: isError,
    refreshing: isFetching,
    handleRefresh: () => { void refetch(); },
    handleResetFilters: () => { setFilters(SUPERADMIN_DASHBOARD_INITIAL_FILTERS); },
  };
}
