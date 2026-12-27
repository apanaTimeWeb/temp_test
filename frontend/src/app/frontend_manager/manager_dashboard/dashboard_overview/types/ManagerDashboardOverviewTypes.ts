export type ManagerDashboardOverviewTimeRange = 'today' | 'this_week' | 'this_month' | 'custom';

export interface ManagerDashboardOverviewTenantScope {
  tenantId: string;
  branchId?: string | null;
  userId?: string;
  enabled?: boolean;
}

export interface ManagerDashboardOverviewQueryParams {
  timeRange?: ManagerDashboardOverviewTimeRange;
  startDate?: string;
  endDate?: string;
  branchId?: string;
}

export interface ManagerDashboardOverviewKpiData {
  title: string;
  value: string | number;
  trend: string;
  icon: string;
  iconClass: string;
}

export interface ManagerDashboardOverviewSeatData {
  id: string;
  status: string;
}

export interface ManagerDashboardOverviewActionItem {
  title: string;
  count: string;
  countClass: string;
  showRenew: boolean;
  href: string;
}

export interface ManagerDashboardOverviewRecentAdmission {
  name: string;
  smartId: string;
  shift: string;
  status?: string;
}

export interface ManagerDashboardOverviewRecentEnquiry {
  id?: string;
  name: string;
  phone: string;
  status: string;
}

export interface ManagerDashboardOverviewLiveShift {
  currentShiftName: string;
  shiftTiming: string;
  timeRemaining: string;
  activeOccupancy: number;
  totalCapacity: number;
  overstayCount: number;
  floorBreakdown?: string;
}

export interface ManagerDashboardOverviewCurrencyDrawerTotal {
  currency: string;
  cashInDrawerMinor: number;
  digitalCollectionsMinor: number;
  totalCollectionsMinor: number;
}

export interface ManagerDashboardOverviewCashDrawer {
  cashInDrawerMinor: number;
  digitalCollectionsMinor: number;
  totalCollectionsMinor: number;
  currency: string;
  currencyTotals?: ManagerDashboardOverviewCurrencyDrawerTotal[];
  settlementStatus: 'pending' | 'verified';
}

export interface ManagerDashboardOverviewOperationalAlerts {
  dropoutRiskCount: number;
  facilityTicketsCount: number;
  hotLeadsCount: number;
}

export interface ManagerDashboardOverviewBirthdayStudent {
  id: string;
  name: string;
  smartId: string;
  seat: string;
  shift: string;
  branch: string;
  phone: string;
  age?: number;
}

export interface ManagerDashboardOverviewData {
  kpiData: ManagerDashboardOverviewKpiData[];
  seatData: ManagerDashboardOverviewSeatData[];
  actionItems: ManagerDashboardOverviewActionItem[];
  recentAdmissions: ManagerDashboardOverviewRecentAdmission[];
  recentEnquiries: ManagerDashboardOverviewRecentEnquiry[];
  liveShift?: ManagerDashboardOverviewLiveShift;
  cashDrawer?: ManagerDashboardOverviewCashDrawer;
  operationalAlerts?: ManagerDashboardOverviewOperationalAlerts;
  birthdays?: ManagerDashboardOverviewBirthdayStudent[];
}

export type ManagerDashboardOverviewScenarioId =
  | 'ACTIVE_RECORDS'
  | 'EMPTY_DATA'
  | 'SERVER_500_ERROR'
  | 'NETWORK_TIMEOUT'
  | 'UNAUTHORIZED_401';
