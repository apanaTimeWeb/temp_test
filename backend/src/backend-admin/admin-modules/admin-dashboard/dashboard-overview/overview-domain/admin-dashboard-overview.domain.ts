// RESPONSIBILITY: Pure domain model for dashboard overview KPIs.
// FLOW: AdminDashboardOverviewQueryController | AdminDashboardOverviewRepository | AdminDashboardOverviewService -> admin-dashboard-overview.domain.ts

export interface AdminDashboardOverviewDomain {
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly operatingBranches: number;
  readonly totalMembers: number;
  readonly activeMembers: number;
  readonly expiringMembers: number;
  readonly totalSeats: number;
  readonly occupiedSeats: number;
  readonly freeSeats: number;
  readonly maintenanceSeats: number;
  readonly totalLockers: number;
  readonly occupiedLockers: number;
  readonly monthlyRevenueMinor: string;
  readonly monthlyExpenseMinor: string;
  readonly pendingDuesMinor: string;
  readonly openComplaints: number;
  readonly openEnquiries: number;
  readonly unreadNotifications: number;
  readonly currency: string;
}
