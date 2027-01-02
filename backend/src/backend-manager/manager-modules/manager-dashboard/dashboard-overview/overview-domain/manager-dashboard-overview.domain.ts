// RESPONSIBILITY: Domain contracts for manager dashboard overview matching frontend_manager/manager_dashboard/dashboard_overview.
// FLOW: ManagerDashboardOverviewQueryController | ManagerDashboardOverviewRepository | ManagerDashboardOverviewService -> manager-dashboard-overview.domain.ts

export type ManagerDashboardOverviewKpiIcon = 'Users' | 'CalendarCheck' | 'Phone' | 'Armchair';
export type ManagerDashboardOverviewSeatStatus =
  | 'available'
  | 'occupied'
  | 'expiring'
  | 'maintenance'
  | 'broken';
export type ManagerDashboardOverviewActionTitle =
  | 'Fees due today'
  | 'Renewals due'
  | 'New enquiries'
  | 'Payment promises';
export type ManagerDashboardOverviewShiftLabel = 'Morning' | 'Afternoon' | 'Evening' | 'Night' | 'Full Day' | (string & {});
export type ManagerDashboardOverviewEnquiryStatus = 'New' | 'Visited' | 'Interested' | 'Converted' | 'Lost';

export interface ManagerDashboardOverviewKpiItem {
  title: string;
  value: string | number;
  trend: string;
  icon: ManagerDashboardOverviewKpiIcon;
}

export interface ManagerDashboardOverviewSeatItem {
  id: string;
  status: ManagerDashboardOverviewSeatStatus;
}

export interface ManagerDashboardOverviewActionItem {
  title: ManagerDashboardOverviewActionTitle;
  count: string;
}

export interface ManagerDashboardOverviewRecentAdmission {
  name: string;
  smartId: string;
  shift: ManagerDashboardOverviewShiftLabel;
  status?: string;
}

export interface ManagerDashboardOverviewRecentEnquiry {
  id: string;
  name: string;
  phone: string;
  status: ManagerDashboardOverviewEnquiryStatus;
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

export interface ManagerDashboardOverviewDomain {
  kpiData: ManagerDashboardOverviewKpiItem[];
  seatData: ManagerDashboardOverviewSeatItem[];
  actionItems: ManagerDashboardOverviewActionItem[];
  recentAdmissions: ManagerDashboardOverviewRecentAdmission[];
  recentEnquiries: ManagerDashboardOverviewRecentEnquiry[];
  liveShift?: ManagerDashboardOverviewLiveShift;
  cashDrawer?: ManagerDashboardOverviewCashDrawer;
  operationalAlerts?: ManagerDashboardOverviewOperationalAlerts;
  birthdays?: ManagerDashboardOverviewBirthdayStudent[];
}
