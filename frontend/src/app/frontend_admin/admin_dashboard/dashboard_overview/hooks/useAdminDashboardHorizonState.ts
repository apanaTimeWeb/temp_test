// RESPONSIBILITY: Manages URL-synced analytics time horizon state (today, this_week, this_month, custom) and validation.
// DATA FLOW: AdminDashboardOverviewMain -> useAdminDashboardHorizonState -> Next.js URL searchParams.
import { isAdminDashboardCustomRangeInvalid } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/isAdminDashboardCustomRangeInvalid';
import {
  ADMIN_DASHBOARD_DEFAULT_TIME_RANGE,
  ADMIN_DASHBOARD_VALID_RANGES,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/admin_dashboard_overview.constants';
import type { AdminDashboardTimeRange } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

function parseValidRange(raw: string | null): AdminDashboardTimeRange {
  if (raw && ADMIN_DASHBOARD_VALID_RANGES.has(raw as AdminDashboardTimeRange)) {
    return raw as AdminDashboardTimeRange;
  }
  return ADMIN_DASHBOARD_DEFAULT_TIME_RANGE;
}

/**
 * Synchronizes dashboard time-range and custom date inputs with URL query params
 * while respecting browser history navigation and flagging inverted date ranges.
 */
export function useAdminDashboardHorizonState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlRange = parseValidRange(searchParams.get('range'));
  const urlFrom = searchParams.get('from') ?? '';
  const urlTo = searchParams.get('to') ?? '';

  const [timeRange, setTimeRangeState] = useState<AdminDashboardTimeRange>(urlRange);
  const [customStartDate, setCustomStartDateState] = useState<string>(urlFrom);
  const [customEndDate, setCustomEndDateState] = useState<string>(urlTo);

  // Sync state when external links or browser back/forward change search params.
  useEffect(() => {
    setTimeRangeState((prev) => (prev === urlRange ? prev : urlRange));
    setCustomStartDateState((prev) => (prev === urlFrom ? prev : urlFrom));
    setCustomEndDateState((prev) => (prev === urlTo ? prev : urlTo));
  }, [urlRange, urlFrom, urlTo]);

  const syncUrlParams = useCallback(
    (nextRange: AdminDashboardTimeRange, nextFrom: string, nextTo: string) => {
      const next = new URLSearchParams(searchParams.toString());
      if (nextRange !== ADMIN_DASHBOARD_DEFAULT_TIME_RANGE) next.set('range', nextRange);
      else next.delete('range');
      if (nextRange === 'custom' && nextFrom) next.set('from', nextFrom);
      else next.delete('from');
      if (nextRange === 'custom' && nextTo) next.set('to', nextTo);
      else next.delete('to');
      const nextStr = next.toString();
      if (nextStr !== searchParams.toString()) {
        router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
      }
    },
    [pathname, router, searchParams],
  );

  const setTimeRange = useCallback(
    (nextRange: AdminDashboardTimeRange) => {
      setTimeRangeState(nextRange);
      syncUrlParams(nextRange, customStartDate, customEndDate);
    },
    [customEndDate, customStartDate, syncUrlParams],
  );

  const setCustomStartDate = useCallback(
    (nextFrom: string) => {
      setCustomStartDateState(nextFrom);
      syncUrlParams(timeRange, nextFrom, customEndDate);
    },
    [customEndDate, syncUrlParams, timeRange],
  );

  const setCustomEndDate = useCallback(
    (nextTo: string) => {
      setCustomEndDateState(nextTo);
      syncUrlParams(timeRange, customStartDate, nextTo);
    },
    [customStartDate, syncUrlParams, timeRange],
  );

  const clearCustomDates = useCallback(() => {
    setCustomStartDateState('');
    setCustomEndDateState('');
    syncUrlParams(timeRange, '', '');
  }, [syncUrlParams, timeRange]);

  const isCustomRangeInvalid = isAdminDashboardCustomRangeInvalid(timeRange, customStartDate, customEndDate);

  return {
    timeRange,
    customStartDate,
    customEndDate,
    isCustomRangeInvalid,
    setTimeRange,
    setCustomStartDate,
    setCustomEndDate,
    clearCustomDates,
  };
}
