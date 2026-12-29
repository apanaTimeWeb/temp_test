// RESPONSIBILITY: Fetch, expose server-driven filters, and map session-scoped KPI view models for Superadmin Dashboard Overview.
// DATA FLOW: API (fetchSuperadminDashboardOverview) -> TanStack Query -> useSuperadminDashboardOverview -> SuperadminDashboardOverviewMain.
import { useCallback, useMemo, useState } from 'react';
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
  const [filters, setFiltersRaw] = useState<SuperadminDashboardFilterState>(SUPERADMIN_DASHBOARD_INITIAL_FILTERS);
  const [loginRole, setLoginRole] = useState<'ALL' | 'SUPERADMIN' | 'ADMIN' | 'MANAGER'>('ALL');

  const setFilters = useCallback((next: SuperadminDashboardFilterState) => {
    setFiltersRaw((prev) => ({
      ...next,
      branch: next.account !== prev.account ? 'all' : next.branch,
    }));
  }, []);

  const hasInvalidCustomRange =
    filters.timeRange === 'custom' &&
    Boolean(filters.startDate) &&
    Boolean(filters.endDate) &&
    filters.startDate > filters.endDate;

  const isCustomIncomplete =
    filters.timeRange === 'custom' && (!filters.startDate || !filters.endDate);

  const { data: overviewEnvelope, isFetching, isError, refetch } = useQuery({
    queryKey: SUPERADMIN_DASHBOARD_OVERVIEW_QUERY_KEYS.scopedOverview(scope, {
      timeRange: filters.timeRange,
      startDate: filters.timeRange === 'custom' ? filters.startDate : '',
      endDate: filters.timeRange === 'custom' ? filters.endDate : '',
      account: filters.account,
      branch: filters.branch,
      plan: filters.plan,
      status: filters.status,
      loginRole,
    }),
    enabled: !hasInvalidCustomRange && !isCustomIncomplete,
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const res = await fetchSuperadminDashboardOverview({ ...filters, loginRole });
      if (!res.success) {
        throw new Error('Failed to load dashboard telemetry');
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
  const options = useMemo(() => buildDashboardFilterOptions(liveData, filters.account), [liveData, filters.account]);
  const collections = useMemo(() => filterDashboardOverviewData(liveData), [liveData]);

  return {
    filters,
    setFilters,
    loginRole,
    setLoginRole,
    liveData,
    infraHealth: liveData.infraHealth ?? SUPERADMIN_DASHBOARD_DEFAULT_INFRA_HEALTH,
    activeKpis,
    ...collections,
    ...options,
    hasQueryError: isError,
    refreshing: isFetching,
    handleRefresh: () => { void refetch(); },
    handleResetFilters: () => {
      setFiltersRaw(SUPERADMIN_DASHBOARD_INITIAL_FILTERS);
      setLoginRole('ALL');
    },
  };
}
