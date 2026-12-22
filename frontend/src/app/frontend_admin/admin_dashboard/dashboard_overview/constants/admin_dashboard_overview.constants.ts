// RESPONSIBILITY: Static UI constants, enum registries, and configuration for admin_dashboard/dashboard_overview.
import { ADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import type {
  AdminDashboardDestinationItem,
  AdminDashboardOperationsPulseCard,
  AdminDashboardTimeRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';
import { StatusCodes } from 'http-status-codes';
import {
  AlertTriangle,
  Armchair,
  Clock,
  Receipt,
  ShieldCheck,
  Users,
  WalletCards,
} from 'lucide-react';

export const ADMIN_DASHBOARD_DEFAULT_TIME_RANGE: AdminDashboardTimeRange = 'this_month';

export const ADMIN_DASHBOARD_VALID_RANGES: ReadonlySet<AdminDashboardTimeRange> = new Set([
  'today',
  'this_week',
  'this_month',
  'custom',
]);

export const ADMIN_DASHBOARD_ALL_BRANCHES_VALUES: ReadonlySet<string> = new Set(['all', 'ALL']);

export const ADMIN_DASHBOARD_DEFAULT_CURRENCY = 'INR';

export const ADMIN_DASHBOARD_CURRENCY_SUBUNIT_MAP: Readonly<Record<string, number>> = {
  JPY: 1,
  KRW: 1,
  VND: 1,
  CLP: 1,
  KWD: 1000,
  BHD: 1000,
  OMR: 1000,
  JOD: 1000,
  TND: 1000,
  IQD: 1000,
  LYD: 1000,
};

export const ADMIN_DASHBOARD_VIRTUALIZATION_THRESHOLD = 50;

export const ADMIN_DASHBOARD_SKELETON_ROW_COUNT = 5;

export const ADMIN_DASHBOARD_LEADERBOARD_ESTIMATED_ROW_HEIGHT = 64;

export const ADMIN_DASHBOARD_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  BAD_GATEWAY: StatusCodes.BAD_GATEWAY,
  SERVICE_UNAVAILABLE: StatusCodes.SERVICE_UNAVAILABLE,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ADMIN_DASHBOARD_TOAST_IDS = {
  SYNC_OVERVIEW: 'admin-dashboard-sync-overview',
  SYNC_LEADERBOARD: 'admin-dashboard-sync-leaderboard',
} as const;

export const ADMIN_DASHBOARD_ERROR_CODES = {
  OVERVIEW_FETCH_FAILED: 'ADMIN_DASHBOARD_OVERVIEW_FETCH_FAILED',
  OVERVIEW_INVALID_PAYLOAD: 'ADMIN_DASHBOARD_OVERVIEW_INVALID_PAYLOAD',
  BRANCH_SUMMARY_FETCH_FAILED: 'ADMIN_DASHBOARD_BRANCH_SUMMARY_FETCH_FAILED',
  BRANCH_SUMMARY_INVALID_PAYLOAD: 'ADMIN_DASHBOARD_BRANCH_SUMMARY_INVALID_PAYLOAD',
} as const;

export const ADMIN_DASHBOARD_DESTINATIONS: readonly AdminDashboardDestinationItem[] = [
  {
    key: 'MEMBERS',
    Icon: Users,
    href: ADMIN_DASHBOARD_OVERVIEW_ROUTES.MEMBERS_DIRECTORY,
  },
  {
    key: 'SEATS',
    Icon: Armchair,
    href: ADMIN_DASHBOARD_OVERVIEW_ROUTES.SEATS_MATRIX,
  },
  {
    key: 'FINANCE',
    Icon: WalletCards,
    href: ADMIN_DASHBOARD_OVERVIEW_ROUTES.FINANCE_PAYMENTS,
  },
] as const;

export const ADMIN_OPERATIONS_PULSE_CARDS: readonly AdminDashboardOperationsPulseCard[] = [
  {
    id: 'pulse-complaints',
    categoryKey: 'PULSE_COMPLAINTS_CAT',
    titleKey: 'PULSE_COMPLAINTS_TITLE',
    badgeKey: 'PULSE_COMPLAINTS_BADGE',
    badgeTheme: 'border-danger bg-danger-bg text-danger-text',
    valueKey: 'PULSE_COMPLAINTS_VAL',
    detailKey: 'PULSE_COMPLAINTS_DETAIL',
    actionTextKey: 'PULSE_COMPLAINTS_CTA',
    actionHref: ADMIN_ROUTES.COMMUNICATION_COMPLAINTS,
    icon: AlertTriangle,
    iconBoxTheme: 'bg-danger-bg border-danger text-danger-text',
    borderTheme: 'admin-kpi-surface--danger',
  },
  {
    id: 'pulse-settlement',
    categoryKey: 'PULSE_SETTLEMENT_CAT',
    titleKey: 'PULSE_SETTLEMENT_TITLE',
    badgeKey: 'PULSE_SETTLEMENT_BADGE',
    badgeTheme: 'border-warning bg-warning-bg text-warning-text',
    valueKey: 'PULSE_SETTLEMENT_VAL',
    detailKey: 'PULSE_SETTLEMENT_DETAIL',
    actionTextKey: 'PULSE_SETTLEMENT_CTA',
    actionHref: ADMIN_ROUTES.ACCOUNTS_DAILY_SETTLEMENT,
    icon: Receipt,
    iconBoxTheme: 'bg-warning-bg border-warning text-warning-text',
    borderTheme: 'admin-kpi-surface--warning',
  },
  {
    id: 'pulse-renewals',
    categoryKey: 'PULSE_RENEWALS_CAT',
    titleKey: 'PULSE_RENEWALS_TITLE',
    badgeKey: 'PULSE_RENEWALS_BADGE',
    badgeTheme: 'border-border-focus bg-primary-subtle text-primary-text',
    valueKey: 'PULSE_RENEWALS_VAL',
    detailKey: 'PULSE_RENEWALS_DETAIL',
    actionTextKey: 'PULSE_RENEWALS_CTA',
    actionHref: ADMIN_ROUTES.FINANCE_AUTO_SUSPEND,
    icon: Clock,
    iconBoxTheme: 'bg-primary-subtle border-border-focus text-primary-text',
    borderTheme: 'admin-kpi-surface--primary',
  },
  {
    id: 'pulse-facility',
    categoryKey: 'PULSE_FACILITY_CAT',
    titleKey: 'PULSE_FACILITY_TITLE',
    badgeKey: 'PULSE_FACILITY_BADGE',
    badgeTheme: 'border-success bg-success-bg text-success-text',
    valueKey: 'PULSE_FACILITY_VAL',
    detailKey: 'PULSE_FACILITY_DETAIL',
    actionTextKey: 'PULSE_FACILITY_CTA',
    actionHref: ADMIN_ROUTES.STAFF_ATTENDANCE,
    icon: ShieldCheck,
    iconBoxTheme: 'bg-success-bg border-success text-success-text',
    borderTheme: 'admin-kpi-surface--success',
  },
] as const;

export const ADMIN_DASHBOARD_SKELETON_KEYS = [
  'skeleton-row-1',
  'skeleton-row-2',
  'skeleton-row-3',
  'skeleton-row-4',
  'skeleton-row-5',
] as const;

export const ADMIN_DASHBOARD_KPI_SKELETON_KEYS = [
  'kpi-skeleton-1',
  'kpi-skeleton-2',
  'kpi-skeleton-3',
  'kpi-skeleton-4',
] as const;

export const ADMIN_DASHBOARD_PULSE_SKELETON_KEYS = [
  'pulse-skeleton-1',
  'pulse-skeleton-2',
  'pulse-skeleton-3',
  'pulse-skeleton-4',
] as const;
