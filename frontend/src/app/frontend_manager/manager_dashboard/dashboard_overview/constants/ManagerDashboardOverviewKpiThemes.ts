import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import type { ManagerDashboardOverviewKpiData } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import type { DashboardTimeRange } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_sections/ManagerDashboardOverviewHeaderBar';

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
  cardBg: 'mgr-kpi-surface--indigo border-primary/40 shadow-lg hover:border-primary/60',
  iconBox: 'bg-primary/15 border-primary/30 text-primary',
  badge: 'bg-primary/15 text-primary border-primary/30',
  valColor: 'text-primary',
  titleColor: 'text-primary',
  strokeClass: 'text-primary',
  textMuted: 'text-secondary',
  accent: 'text-primary',
  progress: 'from-primary to-primary/80',
  glow: 'bg-primary/15 group-hover:bg-primary/25',
};

const AMBER_THEME: ManagerDashboardKpiTheme = {
  cardBg: 'mgr-kpi-surface--amber border-warning/40 shadow-lg hover:border-warning/60',
  iconBox: 'bg-warning/15 border-warning/30 text-warning',
  badge: 'bg-warning/15 text-warning border-warning/30',
  valColor: 'text-warning',
  titleColor: 'text-warning',
  strokeClass: 'text-warning',
  textMuted: 'text-secondary',
  accent: 'text-warning',
  progress: 'from-warning to-warning/80',
  glow: 'bg-warning/15 group-hover:bg-warning/25',
};

const EMERALD_THEME: ManagerDashboardKpiTheme = {
  cardBg: 'mgr-kpi-surface--emerald border-success/40 shadow-lg hover:border-success/60',
  iconBox: 'bg-success/15 border-success/30 text-success',
  badge: 'bg-success/15 text-success border-success/30',
  valColor: 'text-success',
  titleColor: 'text-success',
  strokeClass: 'text-success',
  textMuted: 'text-secondary',
  accent: 'text-success',
  progress: 'from-success to-success/80',
  glow: 'bg-success/15 group-hover:bg-success/25',
};

const SKY_THEME: ManagerDashboardKpiTheme = {
  cardBg: 'mgr-kpi-surface--sky border-info/40 shadow-lg hover:border-info/60',
  iconBox: 'bg-info/15 border-info/30 text-info',
  badge: 'bg-info/15 text-info border-info/30',
  valColor: 'text-info',
  titleColor: 'text-info',
  strokeClass: 'text-info',
  textMuted: 'text-secondary',
  accent: 'text-info',
  progress: 'from-info to-info/80',
  glow: 'bg-info/15 group-hover:bg-info/25',
};

const PURPLE_THEME: ManagerDashboardKpiTheme = {
  cardBg: 'mgr-kpi-surface--purple border-accent/40 shadow-lg hover:border-accent/60',
  iconBox: 'bg-accent/15 border-accent/30 text-accent',
  badge: 'bg-accent/15 text-accent border-accent/30',
  valColor: 'text-accent',
  titleColor: 'text-accent',
  strokeClass: 'text-accent',
  textMuted: 'text-secondary',
  accent: 'text-accent',
  progress: 'from-accent to-accent/80',
  glow: 'bg-accent/15 group-hover:bg-accent/25',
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

export function getManagerDashboardKpiTheme(title: ManagerDashboardOverviewKpiData['title']): ManagerDashboardKpiTheme {
  switch (title) {
    case 'Expiring Members':
    case 'Expiring Soon':
    case 'Renewals Due':
      return AMBER_THEME;
    case 'Attendance Today':
    case 'Today Attendance':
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

export function getManagerDashboardKpiSubtitle(title: string, timeRange: DashboardTimeRange): string {
  switch (title) {
    case 'Total Students':
    case 'Total Members':
      return 'Active enrolled students';
    case 'Expiring Members':
    case 'Expiring Soon':
    case 'Renewals Due':
      return 'Subscriptions expiring soon';
    case 'Attendance Today':
    case 'Today Attendance':
      if (timeRange === 'this_week') return 'Total check-ins this week';
      if (timeRange === 'this_month') return 'Monthly attendance aggregate';
      if (timeRange === 'custom') return 'Check-ins for custom period';
      return 'Check-ins recorded today';
    case 'New Enquiries':
    case 'New Inquiries':
      if (timeRange === 'this_week') return 'Leads logged this week';
      if (timeRange === 'this_month') return 'Total leads this month';
      if (timeRange === 'custom') return 'Leads in custom period';
      return 'Leads awaiting follow-up';
    case 'Occupied Seats':
    case 'Seats Occupied':
      return '75% total hall capacity';
    default:
      return '';
  }
}
