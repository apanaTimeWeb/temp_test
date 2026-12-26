import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import type {
  ManagerDashboardOverviewKpiData,
  ManagerDashboardOverviewTimeRange,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';

export interface ManagerDashboardKpiTheme {
  cardBg: string;
  iconBox: string;
  badge: string;
  valColor: string;
  titleColor: string;
  strokeClass: string;
  textMuted: string;
  accent: string;
  progress: string;
  glow: string;
}

const INDIGO_THEME: ManagerDashboardKpiTheme = {
  cardBg: 'bg-card border-border shadow-card hover:border-primary',
  iconBox: 'bg-primary-subtle border-border text-primary-text',
  badge: 'bg-primary-subtle text-primary-text border-border',
  valColor: 'text-primary-text',
  titleColor: 'text-primary-text',
  strokeClass: 'text-primary-text',
  textMuted: 'text-text-secondary',
  accent: 'text-primary-text',
  progress: 'from-primary to-primary-hover',
  glow: 'bg-primary-subtle',
};

const AMBER_THEME: ManagerDashboardKpiTheme = {
  cardBg: 'bg-card border-border shadow-card hover:border-warning',
  iconBox: 'bg-warning-bg border-border text-warning-text',
  badge: 'bg-warning-bg text-warning-text border-border',
  valColor: 'text-warning-text',
  titleColor: 'text-warning-text',
  strokeClass: 'text-warning',
  textMuted: 'text-text-secondary',
  accent: 'text-warning-text',
  progress: 'from-warning to-warning',
  glow: 'bg-warning-bg',
};

const EMERALD_THEME: ManagerDashboardKpiTheme = {
  cardBg: 'bg-card border-border shadow-card hover:border-success',
  iconBox: 'bg-success-bg border-border text-success-text',
  badge: 'bg-success-bg text-success-text border-border',
  valColor: 'text-success-text',
  titleColor: 'text-success-text',
  strokeClass: 'text-success',
  textMuted: 'text-text-secondary',
  accent: 'text-success-text',
  progress: 'from-success to-success',
  glow: 'bg-success-bg',
};

const SKY_THEME: ManagerDashboardKpiTheme = {
  cardBg: 'bg-card border-border shadow-card hover:border-info',
  iconBox: 'bg-info-bg border-border text-info-text',
  badge: 'bg-info-bg text-info-text border-border',
  valColor: 'text-info-text',
  titleColor: 'text-info-text',
  strokeClass: 'text-info',
  textMuted: 'text-text-secondary',
  accent: 'text-info-text',
  progress: 'from-info to-info',
  glow: 'bg-info-bg',
};

const PURPLE_THEME: ManagerDashboardKpiTheme = {
  cardBg: 'bg-card border-border shadow-card hover:border-primary',
  iconBox: 'bg-purple-bg border-border text-purple-text',
  badge: 'bg-purple-bg text-purple-text border-border',
  valColor: 'text-purple-text',
  titleColor: 'text-purple-text',
  strokeClass: 'text-purple-text',
  textMuted: 'text-text-secondary',
  accent: 'text-purple-text',
  progress: 'from-primary to-primary-hover',
  glow: 'bg-purple-bg',
};

export function getManagerDashboardKpiRoute(title: string): string {
  switch (title) {
    case 'Total Students':
    case 'Total Members':
    case 'Active Students':
    case 'Active Members':
      return MANAGER_DASHBOARD_OVERVIEW_ROUTES.STUDENTS;
    case 'Expiring Members':
    case 'Expiring Soon':
    case 'Renewals Due':
      return MANAGER_DASHBOARD_OVERVIEW_ROUTES.FINANCE_RENEWALS;
    case 'Attendance Today':
    case 'Today Attendance':
    case 'Period Attendance':
      return MANAGER_DASHBOARD_OVERVIEW_ROUTES.ENGAGEMENT_ATTENDANCE;
    case 'New Enquiries':
    case 'New Inquiries':
      return MANAGER_DASHBOARD_OVERVIEW_ROUTES.CRM_ENQUIRIES;
    case 'Occupied Seats':
    case 'Seats Occupied':
      return MANAGER_DASHBOARD_OVERVIEW_ROUTES.SEATS_MATRIX;
    default:
      return MANAGER_DASHBOARD_OVERVIEW_ROUTES.STUDENTS;
  }
}

export function getManagerDashboardKpiTheme(title: string): ManagerDashboardKpiTheme {
  switch (title) {
    case 'Total Students':
    case 'Total Members':
    case 'Active Students':
    case 'Active Members':
      return INDIGO_THEME;
    case 'Expiring Members':
    case 'Expiring Soon':
    case 'Renewals Due':
      return AMBER_THEME;
    case 'Attendance Today':
    case 'Today Attendance':
    case 'Period Attendance':
      return EMERALD_THEME;
    case 'New Enquiries':
    case 'New Inquiries':
      return SKY_THEME;
    case 'Occupied Seats':
    case 'Seats Occupied':
      return PURPLE_THEME;
    default:
      return INDIGO_THEME;
  }
}

export function getManagerDashboardKpiSubtitleKey(
  kpi: ManagerDashboardOverviewKpiData,
  timeRange: ManagerDashboardOverviewTimeRange = 'today',
): string | null {
  switch (kpi.title) {
    case 'Total Students':
    case 'Total Members':
    case 'Active Students':
    case 'Active Members':
      return 'kpi_subtitle_total_members';
    case 'Expiring Members':
    case 'Expiring Soon':
    case 'Renewals Due':
      return 'kpi_subtitle_renewals_due';
    case 'Attendance Today':
    case 'Today Attendance':
    case 'Period Attendance':
      return timeRange === 'today' ? 'kpi_subtitle_attendance_today' : 'kpi_subtitle_attendance_period';
    case 'New Enquiries':
    case 'New Inquiries':
      return timeRange === 'today' ? 'kpi_subtitle_enquiries_today' : 'kpi_subtitle_enquiries_period';
    case 'Occupied Seats':
    case 'Seats Occupied':
      return 'kpi_subtitle_occupied_seats';
    default:
      return null;
  }
}

export function getManagerDashboardKpiSubtitle(
  kpi: ManagerDashboardOverviewKpiData,
  timeRange: ManagerDashboardOverviewTimeRange = 'today',
): string {
  switch (kpi.title) {
    case 'Total Students':
    case 'Total Members':
    case 'Active Students':
    case 'Active Members':
      return 'Active registered profiles';
    case 'Expiring Members':
    case 'Expiring Soon':
    case 'Renewals Due':
      return 'Expiring in next 7 days';
    case 'Attendance Today':
    case 'Today Attendance':
    case 'Period Attendance':
      return timeRange === 'today' ? 'Live biometric & QR scans' : 'Cumulative period scans';
    case 'New Enquiries':
    case 'New Inquiries':
      return timeRange === 'today' ? 'Walk-ins & digital leads' : 'Leads acquired in period';
    case 'Occupied Seats':
    case 'Seats Occupied':
      return 'Current live hall capacity';
    default:
      return kpi.trend || 'Live metric';
  }
}
