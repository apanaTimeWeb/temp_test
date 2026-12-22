// RESPONSIBILITY: Shared TypeScript types and interfaces for admin_dashboard/dashboard_overview.
import type { ElementType } from 'react';

export type AdminDashboardTimeRange = 'today' | 'this_week' | 'this_month' | 'custom';

export type AdminDashboardSortMetric =
  | 'profit'
  | 'occupancy'
  | 'renewal'
  | 'revenue'
  | 'expenses'
  | 'branch';

export type AdminDashboardSortDirection = 'asc' | 'desc';

export type AdminDashboardSyncStatus = 'loading' | 'syncing' | 'error' | 'synced';

export interface AdminDashboardQueryTenantScope {
  libraryId: string | null;
  branchId: string | null;
  userId: string;
  role: string;
}

export interface AdminDashboardWindowParams {
  branchId?: string;
  range?: AdminDashboardTimeRange;
  startDate?: string;
  endDate?: string;
}

export interface AdminDashboardOverviewPayload {
  activeMembers?: number;
  totalMembers?: number;
  expiringMembers?: number;
  occupiedSeats?: number;
  totalSeats?: number;
  totalLockers?: number;
  occupiedLockers?: number;
  monthlyRevenueMinor?: string;
  monthlyExpenseMinor?: string;
  pendingDuesMinor?: string;
  openComplaints?: number;
  openEnquiries?: number;
  unreadNotifications?: number;
  currency?: string;
}

export interface AdminDashboardBranchSummaryRow {
  branchId?: string;
  branchName?: string;
  city?: string | null;
  managerName?: string | null;
  activeMembers?: number;
  occupiedSeats?: number;
  totalSeats?: number;
  revenueMinor?: string;
  expensesMinor?: string;
  renewalRate?: number;
  openComplaints?: number;
}

export interface AdminDashboardBranchSummaryPayload {
  currency?: string;
  branchSummary?: AdminDashboardBranchSummaryRow[];
}

export interface AdminDashboardRemoteOverview {
  activeMembers?: number;
  totalMembers?: number;
  expiringMembers?: number;
  occupiedSeats?: number;
  totalSeats?: number;
  totalLockers?: number;
  occupiedLockers?: number;
  monthlyRevenueMinor?: string;
  monthlyExpenseMinor?: string;
  pendingDuesMinor?: string;
  openComplaints?: number;
  openEnquiries?: number;
  unreadNotifications?: number;
  currency?: string;
}

export interface BranchBenchmarkItem {
  id: string;
  name: string;
  city: string;
  managerName: string;
  totalSeats: number;
  occupiedSeats: number;
  occupancyRate: number;
  revenueMtdRupees: number;
  expensesMtdRupees: number;
  netProfitRupees: number;
  renewalRate: number;
  topBottleneck: string;
  revenueDisplay?: number;
  expensesDisplay?: number;
  profitDisplay?: number;
}

export interface AdminDashboardExecutiveKpiItem {
  id: string;
  title: string;
  periodBadge: string | null;
  value: string;
  subtext: string;
  Icon: ElementType;
  trend?: string;
  theme: string;
}

export interface AdminDashboardKpiThemeConfig {
  cardBorderBg: string;
  iconBox: string;
  iconColor: string;
  strokeColor: string;
  badgeBg: string;
  trendColor: string;
}

export interface AdminDashboardOperationsPulseCard {
  id: string;
  categoryKey: string;
  titleKey: string;
  badgeKey: string;
  badgeTheme: string;
  valueKey: string;
  detailKey: string;
  actionTextKey: string;
  actionHref: string;
  icon: ElementType;
  iconBoxTheme: string;
  borderTheme: string;
}

export interface AdminDashboardOperationsPulseOverview {
  openComplaints?: number;
  pendingDuesMinor?: string;
  expiringMembers?: number;
  occupiedLockers?: number;
  totalLockers?: number;
  currency?: string;
}

export interface AdminDashboardDestinationItem {
  key: string;
  Icon: ElementType;
  href: string;
}

export interface AdminDashboardOverviewKpisProps {
  kpis: AdminDashboardExecutiveKpiItem[];
  sectionLabel: string;
  isLoading?: boolean;
  loadingLabel?: string;
}

export interface AdminDashboardOperationsPulseProps {
  remoteOverview?: AdminDashboardOperationsPulseOverview | null;
  isLoading?: boolean;
  syncStatus?: AdminDashboardSyncStatus;
}

export interface AdminDashboardOverviewDestinationsProps {
  destinations: readonly AdminDashboardDestinationItem[];
  sectionLabel: string;
  openLabel: string;
  getTitle: (key: string) => string;
  getUnavailable: (key: string) => string;
}

export interface AdminDashboardBranchLeaderboardProps {
  timeRange?: AdminDashboardTimeRange;
  customStartDate?: string;
  customEndDate?: string;
}

export interface AdminDashboardBranchLeaderboardRowProps {
  item: BranchBenchmarkItem;
  rank: number;
  formatRupees: (amount: number) => string;
}

export interface AdminDashboardOverviewSectionErrorBoundaryProps {
  sectionName: string;
  children: React.ReactNode;
}
