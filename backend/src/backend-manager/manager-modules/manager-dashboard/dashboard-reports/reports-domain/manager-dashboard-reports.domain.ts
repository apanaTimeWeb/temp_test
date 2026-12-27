// RESPONSIBILITY: Domain contracts for manager dashboard reports matching frontend_manager/manager_dashboard/dashboard_reports.
// FLOW: ManagerDashboardReportsQueryController | ManagerDashboardReportsQueryDto | ManagerDashboardReportsRepository | ManagerDashboardReportsRepositoryBase | +1 more -> manager-dashboard-reports.domain.ts

export type ManagerDashboardReportRange = 'This Week' | 'This Month' | 'Last 30 Days';
export type ManagerDashboardReportsKpiIcon = 'Users' | 'CalendarCheck' | 'UserPlus' | 'Phone';

export interface ManagerDashboardReportsKpiCard {
  title: string;
  value: string;
  icon: ManagerDashboardReportsKpiIcon;
  trend?: string;
}

export interface ManagerDashboardReportsSeriesPoint {
  name?: string;
  date?: string;
  day?: string;
  value: number;
}

export interface ManagerDashboardReportsGrowthPoint {
  date: string;
  joined: number;
  exited: number;
}

export interface ManagerDashboardReportsAttendancePoint {
  day: string;
  avg: number;
}

export interface ManagerDashboardReportsAbsenteeChartPoint {
  name: string;
  absences: number;
}

export interface ManagerDashboardReportsComplaintPoint {
  name: string;
  value: number;
}

export interface ManagerDashboardReportsTableAbsenteeRow {
  id?: string;
  name: string;
  smartId: string;
  shift: string;
  daysAbsent: number;
  lastPresent: string;
}

export interface ManagerDashboardReportsConversionRow {
  month: string;
  newEnq: number;
  converted: number;
  rate: string;
}

export interface ManagerDashboardReportsSeatRow {
  shift: string;
  occupancy: string;
  avgDuration: string;
}

export interface ManagerDashboardReportsLockerRow {
  type: string;
  occupied: number;
  total: number;
  pct: string;
}

export interface ManagerDashboardReportsMaintenanceRow {
  id?: string;
  item: string;
  location: string;
  reported: string;
  status?: string;
  priority?: 'High' | 'Medium' | 'Low' | null;
}

export interface ManagerDashboardReportsShiftProfitabilityRow {
  shift: string;
  timing: string;
  studentsCount: number;
  totalMembersCount?: number;
  monthlyRate: number;
  monthlyRateMinor?: number;
  grossRevenue: number;
  grossRevenueMinor?: number;
  activeCollectedMinor?: number;
  inactiveCollectedMinor?: number;
  currency?: string;
  collectionRate: string | null;
  marginRating: 'High' | 'Good' | 'Moderate' | null;
}

export interface ManagerDashboardReportsDomain {
  kpiCards: ManagerDashboardReportsKpiCard[];
  occupancyData: ManagerDashboardReportsSeriesPoint[];
  growthData: ManagerDashboardReportsGrowthPoint[];
  attendanceData: ManagerDashboardReportsAttendancePoint[];
  absenteesChartData: ManagerDashboardReportsAbsenteeChartPoint[];
  complaintsData: ManagerDashboardReportsComplaintPoint[];
  absenteeRows: ManagerDashboardReportsTableAbsenteeRow[];
  conversionRows: ManagerDashboardReportsConversionRow[];
  seatRows: ManagerDashboardReportsSeatRow[];
  lockerRows: ManagerDashboardReportsLockerRow[];
  maintenanceRows: ManagerDashboardReportsMaintenanceRow[];
  shiftProfitabilityRows: ManagerDashboardReportsShiftProfitabilityRow[];
}
