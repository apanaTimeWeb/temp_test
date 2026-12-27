/** Module-local component props and UI/state types extracted from component files. */
import type {
  ManagerDashboardOverviewActionItem,
  ManagerDashboardOverviewBirthdayStudent,
  ManagerDashboardOverviewCurrencyDrawerTotal,
  ManagerDashboardOverviewKpiData,
  ManagerDashboardOverviewRecentAdmission,
  ManagerDashboardOverviewRecentEnquiry,
  ManagerDashboardOverviewSeatData,
  ManagerDashboardOverviewTimeRange,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import type { ErrorInfo, ReactNode } from 'react';

export type ManagerDashboardOverviewEmptyStateProps = {
  children: ReactNode;
  className?: string;
  testId?: string;
};

export interface ManagerDashboardOverviewErrorFallbackProps {
  onRetry: () => void;
}

export interface ManagerDashboardOverviewHeaderBarProps {
  currentDateStr: string;
  isFetching: boolean;
  onRefresh: () => void;
  timeRange: ManagerDashboardOverviewTimeRange;
  onTimeRangeChange: (range: ManagerDashboardOverviewTimeRange) => void;
  customStartDate: string;
  onCustomStartDateChange: (val: string) => void;
  customEndDate: string;
  onCustomEndDateChange: (val: string) => void;
  dateValidationError?: string | null;
  todayIso?: string;
  managerName?: string;
  branchName?: string;
  liveHeadcount?: number;
  totalCapacity?: number;
}

export interface ManagerDashboardOverviewKpiGridProps {
  kpiData: ManagerDashboardOverviewKpiData[];
  timeRange?: ManagerDashboardOverviewTimeRange;
  timeRangeLabel?: string;
}

export interface ManagerDashboardOverviewRecentActivityProps {
  admissions: ManagerDashboardOverviewRecentAdmission[];
  enquiries: ManagerDashboardOverviewRecentEnquiry[];
  studentsHref: string;
  enquiriesHref: string;
  timeRangeLabel?: string;
}

export interface ManagerDashboardOverviewErrorBoundaryProps {
  children: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

export interface ManagerDashboardOverviewErrorBoundaryState {
  hasError: boolean;
}

export interface ManagerDashboardOverviewErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export interface ManagerDashboardOverviewActionItemsProps {
  items: ManagerDashboardOverviewActionItem[];
  timeRangeLabel?: string;
}

export interface ManagerDashboardOverviewSeatMatrixProps {
  seatData: ManagerDashboardOverviewSeatData[];
  timeRangeLabel?: string;
}

export interface ManagerDashboardOverviewLiveShiftBarProps {
  currentShiftName?: string;
  shiftTiming?: string;
  timeRemaining?: string;
  activeOccupancy?: number;
  totalCapacity?: number;
  overstayCount?: number;
  floorBreakdown?: string;
  timeRangeLabel?: string;
}

export interface ManagerDashboardOverviewCashDrawerCardProps {
  cashInDrawerMinor?: number;
  digitalCollectionsMinor?: number;
  totalCollectionsMinor?: number;
  currency?: string;
  currencyTotals?: ManagerDashboardOverviewCurrencyDrawerTotal[];
  settlementStatus?: 'pending' | 'verified';
  timeRangeLabel?: string;
}

export interface ManagerDashboardOverviewOperationalAlertsProps {
  dropoutRiskCount?: number;
  facilityTicketsCount?: number;
  hotLeadsCount?: number;
  timeRangeLabel?: string;
}

export interface ManagerDashboardOverviewBirthdayWidgetProps {
  birthdays?: ManagerDashboardOverviewBirthdayStudent[];
  branchId?: string | null;
}

export type ManagerDashboardOverviewTrendTone = 'up' | 'down' | 'neutral';
