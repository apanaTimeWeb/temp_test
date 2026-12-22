// config/superadmin_usage_quota_requests.url_config.ts
export const SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES = {
  root: '/superadmin/superadmin_usage/usage_quota_requests',
  overview: '/superadmin/superadmin_usage/usage_overview',
  plans: '/superadmin/superadmin_plans/plans_pricing_catalog',
  subscriptions: '/superadmin/superadmin_subscriptions/subscriptions_overview',
} as const;

export const SUPERADMIN_USAGE_QUOTA_REQUESTS_API = {
  list: '/api/v1/superadmin/usage/quota-requests',
  kpis: '/api/v1/superadmin/usage/quota-requests/kpis',
  approve: (id: string) => `/api/v1/superadmin/usage/quota-requests/${encodeURIComponent(id)}/approve`,
  reject: (id: string) => `/api/v1/superadmin/usage/quota-requests/${encodeURIComponent(id)}/reject`,
} as const;
