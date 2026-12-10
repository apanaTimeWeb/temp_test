// RESPONSIBILITY: Domain contracts for manager dashboard overview matching frontend_manager/manager_dashboard/dashboard_overview.
// FLOW: ManagerDashboardOverviewQueryController | ManagerDashboardOverviewRepository | ManagerDashboardOverviewService -> manager-dashboard-overview.domain.ts

export type ManagerDashboardOverviewKpiIcon = 'Users' | 'CalendarCheck' | 'Phone' | 'Armchair';
export type ManagerDashboardOverviewSeatStatus = 'available' | 'occupied' | 'expiring';
export type ManagerDashboardOverviewActionTitle = 'Fees due today' | 'Renewals due' | 'New enquiries';
export type ManagerDashboardOverviewShiftLabel = 'Morning' | 'Afternoon' | 'Evening' | 'Night' | 'Full Day';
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
}

export interface ManagerDashboardOverviewRecentEnquiry {
  id: string;
  name: string;
  phone: string;
  status: ManagerDashboardOverviewEnquiryStatus;
}

export interface ManagerDashboardOverviewDomain {
  kpiData: ManagerDashboardOverviewKpiItem[];
  seatData: ManagerDashboardOverviewSeatItem[];
  actionItems: ManagerDashboardOverviewActionItem[];
  recentAdmissions: ManagerDashboardOverviewRecentAdmission[];
  recentEnquiries: ManagerDashboardOverviewRecentEnquiry[];
}
