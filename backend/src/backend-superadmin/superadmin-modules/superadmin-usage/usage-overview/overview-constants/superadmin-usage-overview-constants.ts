// RESPONSIBILITY: Route prefix, permission codes, limits and event names for usage-overview.
// FLOW: SuperadminUsageOverviewFilterDto | SuperadminUsageOverviewLibraryUsageDetailQueryService | SuperadminUsageOverviewQueryController | SuperadminUsageOverviewSystemUsageSummaryQueryService | +1 more -> superadmin-usage-overview-constants.ts

export const SUPERADMIN_USAGE_OVERVIEW_MODULE = 'superadmin-usage-overview' as const;
export const SUPERADMIN_USAGE_OVERVIEW_ROUTE_PREFIX = 'superadmin/usage/overview' as const;

export const SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS = {
  VIEW: 'superadmin.usage.overview.view',
  DETAIL: 'superadmin.usage.overview.detail',
} as const;

export const SUPERADMIN_USAGE_SEVERITIES = [
  'NORMAL',
  'WARNING_80',
  'CRITICAL_90',
  'EXCEEDED_100',
] as const;

export const SUPERADMIN_USAGE_OVERAGE_POLICIES = [
  'HARD_STOP',
  'UPGRADE_REQUIRED',
  'ADDON_ACTIVE',
] as const;
