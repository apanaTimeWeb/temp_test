// config/superadmin_data_overview.url_config.ts
// Canonical URL config for Superadmin Data Overview Cockpit

export const SUPERADMIN_DATA_OVERVIEW_ROUTES = {
  root: '/superadmin/superadmin_data/data_overview' as const,
} as const;

export const SUPERADMIN_DATA_OVERVIEW_API = {
  getOverviewMetrics: '/api/v1/superadmin/data/overview/metrics' as const,
  getRpoRtoStatus: '/api/v1/superadmin/data/overview/rpo-rto-status' as const,
  getRecentActivity: '/api/v1/superadmin/data/overview/recent-activity' as const,
  getStorageBreakdown: '/api/v1/superadmin/data/overview/storage-breakdown' as const,
  triggerQuickBackup: '/api/v1/superadmin/data/overview/quick-backup' as const,
  triggerRestoreDrill: '/api/v1/superadmin/data/overview/restore-drill' as const,
  downloadBackup: (id: string) => `/api/v1/superadmin/data/overview/backup/${encodeURIComponent(id)}/download`,
} as const;
