// RESPONSIBILITY: Define stable module-owned constants for dashboard overview; it does not perform I/O or mutate feature state.
// FLOW: Feature consumers -> superadmin_dashboard/dashboard_overview/constants/SuperadminDashboardOverviewStaticConstants.ts -> typed constants -> component/hook/config behavior.
import {
  AlertTriangle,
  CreditCard,
  Headphones,
  CloudUpload,
  CircleHelp,
  Landmark,
  Users,
  IndianRupee,
  Clock3,
  GitBranch,
  UserCheck,
  HardDrive,
  CheckCircle2,
  PowerOff,
  Receipt,
  ShieldCheck,
  Building2,
  Lock,
} from 'lucide-react';

/** Static module-owned options/status mapping extracted from SuperadminDashboardOverviewRecentLibrariesTable.tsx. */
export const SUPERADMIN_DASHBOARD_RECENT_LIBRARIES_TABLE_PLAN_CLS = {
  Basic:      'sa-badge--info',
  Starter:    'sa-badge--info',
  Pro:        'sa-badge--primary',
  Enterprise: 'sa-badge',
};

/** Static module-owned options/status mapping extracted from SuperadminDashboardOverviewActionItemsPanel.tsx. */
export const SUPERADMIN_DASHBOARD_ACTION_ITEMS_PANEL_ICON_MAP = {
  warning:         AlertTriangle,
  credit_card_off: CreditCard,
  support_agent:   Headphones,
  cloud_upload:    CloudUpload,
  '⚠️': AlertTriangle,
  '🔴': AlertTriangle,
  '🔵': CircleHelp,
};

/** Static module-owned options/status mapping extracted from SuperadminDashboardOverviewKpiCard.tsx. */
export const SUPERADMIN_DASHBOARD_KPI_CARD_ICON_MAP = {
  store: Landmark,
  groups: Users,
  currency_rupee: IndianRupee,
  pending_actions: Clock3,
  git_branch: GitBranch,
  user_check: UserCheck,
  hard_drive: HardDrive,
  check_circle: CheckCircle2,
  power_off: PowerOff,
  receipt: Receipt,
  shield_check: ShieldCheck,
  building: Building2,
  lock: Lock,
};

import type {
  SuperadminDashboardFilterState,
  SuperadminDashboardInfrastructureHealthExtended,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewOperationalTypes';

/** Fallback infrastructure health values used when telemetry is not yet populated. */
export const SUPERADMIN_DASHBOARD_DEFAULT_INFRA_HEALTH: SuperadminDashboardInfrastructureHealthExtended = {
  uptime: '—',
  activeUsers: 0,
  apiLatency: '—',
  lastBackup: '—',
  serverStatus: 'degraded',
  apiErrorRate: '—',
  databaseStatus: 'degraded',
  dbConnections: '—',
  dbReadLatency: '—',
  dbWriteLatency: '—',
  backupSize: '—',
  backupStatus: 'none',
  failedJobsCount: 0,
};

/** Default filter state for Superadmin Dashboard Overview. */
export const SUPERADMIN_DASHBOARD_INITIAL_FILTERS: SuperadminDashboardFilterState = {
  timeRange: 'all',
  startDate: '',
  endDate: '',
  account: 'all',
  branch: 'all',
  plan: 'all',
  status: 'all',
};
