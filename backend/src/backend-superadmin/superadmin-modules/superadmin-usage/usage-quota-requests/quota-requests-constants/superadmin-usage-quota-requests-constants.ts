// RESPONSIBILITY: Route prefix, permission codes, limits and event names for usage-quota-requests.
// FLOW: SuperadminUsageQuotaRequestsCommandController | SuperadminUsageQuotaRequestsQueryController | SuperadminUsageQuotaRequestsQuotaRequestApproveService | SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService | +2 more -> superadmin-usage-quota-requests-constants.ts

export const SUPERADMIN_USAGE_QUOTA_REQUESTS_MODULE =
  'superadmin-usage-quota-requests' as const;
export const SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX =
  'superadmin/usage/quota-requests' as const;

export const SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS = {
  VIEW: 'superadmin.usage.quota_requests.view',
  APPROVE: 'superadmin.usage.quota_requests.approve',
  REJECT: 'superadmin.usage.quota_requests.reject',
} as const;

export const SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS = {
  APPROVED: 'USAGE.QUOTA_REQUEST.APPROVED',
  REJECTED: 'USAGE.QUOTA_REQUEST.REJECTED',
} as const;
