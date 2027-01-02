'use client';
// RESPONSIBILITY: Orchestrate manager dashboard overview UI sections from live TanStack Query state and URL search params.

import { ManagerDashboardOverviewHeaderBar } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_sections/ManagerDashboardOverviewHeaderBar';
import { ManagerDashboardOverviewKpiGrid } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_sections/ManagerDashboardOverviewKpiGrid';
import { ManagerDashboardOverviewRecentActivity } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_sections/ManagerDashboardOverviewRecentActivity';
import { ManagerDashboardOverviewErrorBoundary } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_states/ManagerDashboardOverviewErrorBoundary';
import { ManagerDashboardOverviewErrorState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_states/ManagerDashboardOverviewErrorState';
import { ManagerDashboardOverviewLoadingState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_states/ManagerDashboardOverviewLoadingState';
import { ManagerDashboardOverviewActionItems } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_widgets/ManagerDashboardOverviewActionItems';
import { ManagerDashboardOverviewBirthdayWidget } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_widgets/ManagerDashboardOverviewBirthdayWidget';
import { ManagerDashboardOverviewCashDrawerCard } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_widgets/ManagerDashboardOverviewCashDrawerCard';
import { ManagerDashboardOverviewLiveShiftBar } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_widgets/ManagerDashboardOverviewLiveShiftBar';
import { ManagerDashboardOverviewOperationalAlerts } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_widgets/ManagerDashboardOverviewOperationalAlerts';
import { ManagerDashboardOverviewSeatMatrix } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_widgets/ManagerDashboardOverviewSeatMatrix';
import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { ManagerDashboardOverviewRequestError } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.api';
import {
  ManagerDashboardOverviewContractBlockedError,
  useManagerDashboardData,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewData';
import { useManagerDashboardOverviewSessionProfile } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewSessionProfile';
import type { ManagerDashboardOverviewTimeRange } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { format } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

const VALID_TIME_RANGES: readonly ManagerDashboardOverviewTimeRange[] = [
  'today',
  'this_week',
  'this_month',
  'custom',
];

function parseTimeRange(raw: string | null): ManagerDashboardOverviewTimeRange {
  if (raw && VALID_TIME_RANGES.includes(raw as ManagerDashboardOverviewTimeRange)) {
    return raw as ManagerDashboardOverviewTimeRange;
  }
  return 'today';
}

export function ManagerDashboardOverviewClient() {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionProfile = useManagerDashboardOverviewSessionProfile();

  const branchParam = searchParams?.get('branchId') || searchParams?.get('branch') || undefined;
  const timeRange = parseTimeRange(searchParams?.get('timeRange') ?? null);
  const customStartDate = searchParams?.get('startDate') || '';
  const customEndDate = searchParams?.get('endDate') || '';

  const [currentDateStr, setCurrentDateStr] = useState<string>('');

  // Dependency rationale: format client display date after mount with active locale to avoid SSR hydration mismatch.
  useEffect(() => {
    setCurrentDateStr(format(new Date(), 'EEE, d MMM yyyy', { locale: locale === 'hi' ? hi : enUS }));
  }, [locale]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams?.toString() ?? '');
      for (const [key, val] of Object.entries(updates)) {
        if (val) next.set(key, val);
        else next.delete(key);
      }
      const query = next.toString();
      router.replace(query ? `${MANAGER_DASHBOARD_OVERVIEW_ROUTES.root}?${query}` : MANAGER_DASHBOARD_OVERVIEW_ROUTES.root);
    },
    [router, searchParams],
  );

  const todayIso = useMemo(
    () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()),
    [],
  );

  const handleTimeRangeChange = useCallback(
    (nextRange: ManagerDashboardOverviewTimeRange) => {
      if (nextRange === 'custom') {
        updateUrlParams({
          timeRange: nextRange,
          startDate: customStartDate || todayIso,
          endDate: customEndDate || todayIso,
        });
        return;
      }
      updateUrlParams({ timeRange: nextRange, startDate: undefined, endDate: undefined });
    },
    [customEndDate, customStartDate, todayIso, updateUrlParams],
  );

  const customDateError = useMemo(() => {
    if (timeRange !== 'custom') return null;
    if (!customStartDate || !customEndDate) return tManagerUi('date_error_incomplete');
    if (customStartDate > customEndDate) return tManagerUi('date_error_inverted');
    if (customEndDate > todayIso) return tManagerUi('date_error_future');
    return null;
  }, [customEndDate, customStartDate, tManagerUi, timeRange, todayIso]);

  const queryParams = useMemo(
    () => ({
      timeRange,
      startDate: timeRange === 'custom' && customStartDate ? customStartDate : undefined,
      endDate: timeRange === 'custom' && customEndDate ? customEndDate : undefined,
      branchId: branchParam,
    }),
    [branchParam, customEndDate, customStartDate, timeRange],
  );

  const { data, isPending, isError, error, refetch, isFetching } = useManagerDashboardData(queryParams, {
    tenantId: sessionProfile.tenantId,
    branchId: sessionProfile.branchId,
    userId: sessionProfile.userId,
    enabled: sessionProfile.isReady && !customDateError,
  });

  const liveBadgeLabel = tManagerUi('badge_live');

  const timeRangeLabel = useMemo(() => {
    switch (timeRange) {
      case 'this_week':
        return tManagerUi('period_this_week');
      case 'this_month':
        return tManagerUi('period_this_month');
      case 'custom':
        return tManagerUi('period_custom');
      default:
        return tManagerUi('period_today');
    }
  }, [tManagerUi, timeRange]);

  const headerNode = (
    <ManagerDashboardOverviewHeaderBar
      currentDateStr={currentDateStr}
      isFetching={isFetching}
      onRefresh={() => void refetch()}
      timeRange={timeRange}
      onTimeRangeChange={handleTimeRangeChange}
      customStartDate={customStartDate}
      onCustomStartDateChange={(val) => updateUrlParams({ startDate: val || undefined })}
      customEndDate={customEndDate}
      onCustomEndDateChange={(val) => updateUrlParams({ endDate: val || undefined })}
      dateValidationError={customDateError}
      todayIso={todayIso}
      managerName={sessionProfile.managerName}
      branchName={branchParam}
      liveHeadcount={data?.liveShift?.activeOccupancy}
      totalCapacity={data?.liveShift?.totalCapacity}
    />
  );

  if (customDateError) {
    return (
      <div className="space-y-6">
        {headerNode}
        <ManagerDashboardOverviewErrorState message={customDateError} />
      </div>
    );
  }
  if (isPending) return <ManagerDashboardOverviewLoadingState />;
  if (isError && error instanceof ManagerDashboardOverviewContractBlockedError) {
    return (
      <div className="space-y-6">
        {headerNode}
        <ManagerDashboardOverviewErrorState message={tManagerUi('dashboard_data_unavailable')} />
      </div>
    );
  }
  if (isError) {
    const fallbackErr = tManagerUi('unable_to_load_dashboard_data');
    const safeErr =
      error instanceof ManagerDashboardOverviewRequestError &&
      error.statusCode >= 400 &&
      error.statusCode !== 401 &&
      error.statusCode < 500
        ? resolveSafeApiErrorMessage(error.safeMessage, error.statusCode, fallbackErr)
        : fallbackErr;
    return (
      <div className="space-y-6">
        {headerNode}
        <ManagerDashboardOverviewErrorState
          message={safeErr}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }
  if (!data) {
    return (
      <div className="space-y-6">
        {headerNode}
        <ManagerDashboardOverviewErrorState message={tManagerUi('dashboard_data_unavailable')} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {headerNode}

      <ManagerDashboardOverviewErrorBoundary>
        <ManagerDashboardOverviewLiveShiftBar
          currentShiftName={data.liveShift?.currentShiftName}
          shiftTiming={data.liveShift?.shiftTiming}
          timeRemaining={data.liveShift?.timeRemaining}
          activeOccupancy={data.liveShift?.activeOccupancy}
          totalCapacity={data.liveShift?.totalCapacity}
          overstayCount={data.liveShift?.overstayCount}
          floorBreakdown={data.liveShift?.floorBreakdown}
          timeRangeLabel={liveBadgeLabel}
        />
      </ManagerDashboardOverviewErrorBoundary>

      <ManagerDashboardOverviewErrorBoundary>
        <ManagerDashboardOverviewKpiGrid
          kpiData={data.kpiData}
          timeRange={timeRange}
          timeRangeLabel={timeRangeLabel}
        />
      </ManagerDashboardOverviewErrorBoundary>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6">
          <ManagerDashboardOverviewErrorBoundary>
            <ManagerDashboardOverviewCashDrawerCard
              cashInDrawerMinor={data.cashDrawer?.cashInDrawerMinor}
              digitalCollectionsMinor={data.cashDrawer?.digitalCollectionsMinor}
              totalCollectionsMinor={data.cashDrawer?.totalCollectionsMinor}
              currency={data.cashDrawer?.currency}
              currencyTotals={data.cashDrawer?.currencyTotals}
              settlementStatus={data.cashDrawer?.settlementStatus}
              timeRangeLabel={timeRangeLabel}
            />
          </ManagerDashboardOverviewErrorBoundary>
        </div>
        <div className="lg:col-span-6">
          <ManagerDashboardOverviewErrorBoundary>
            <ManagerDashboardOverviewOperationalAlerts
              dropoutRiskCount={data.operationalAlerts?.dropoutRiskCount}
              facilityTicketsCount={data.operationalAlerts?.facilityTicketsCount}
              hotLeadsCount={data.operationalAlerts?.hotLeadsCount}
              timeRangeLabel={liveBadgeLabel}
            />
          </ManagerDashboardOverviewErrorBoundary>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ManagerDashboardOverviewErrorBoundary>
            <ManagerDashboardOverviewSeatMatrix seatData={data.seatData} timeRangeLabel={liveBadgeLabel} />
          </ManagerDashboardOverviewErrorBoundary>
        </div>
        <div className="lg:col-span-5">
          <ManagerDashboardOverviewErrorBoundary>
            <ManagerDashboardOverviewActionItems items={data.actionItems} timeRangeLabel={liveBadgeLabel} />
          </ManagerDashboardOverviewErrorBoundary>
        </div>
      </div>

      <ManagerDashboardOverviewErrorBoundary>
        <ManagerDashboardOverviewBirthdayWidget
          birthdays={data.birthdays}
          branchId={branchParam ?? sessionProfile.branchId}
        />
      </ManagerDashboardOverviewErrorBoundary>

      <ManagerDashboardOverviewErrorBoundary>
        <ManagerDashboardOverviewRecentActivity
          admissions={data.recentAdmissions}
          enquiries={data.recentEnquiries}
          studentsHref={MANAGER_DASHBOARD_OVERVIEW_ROUTES.STUDENTS}
          enquiriesHref={MANAGER_DASHBOARD_OVERVIEW_ROUTES.CRM_ENQUIRIES}
          timeRangeLabel={liveBadgeLabel}
        />
      </ManagerDashboardOverviewErrorBoundary>
    </div>
  );
}
