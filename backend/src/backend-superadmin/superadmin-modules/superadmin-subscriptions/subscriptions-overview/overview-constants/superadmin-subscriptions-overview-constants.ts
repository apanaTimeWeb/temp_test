// RESPONSIBILITY: Route prefix, permission codes, limits and event names for subscriptions-overview.
// FLOW: SuperadminSubscriptionsOverviewCommandController | SuperadminSubscriptionsOverviewFilterDto | SuperadminSubscriptionsOverviewQueryController | SuperadminSubscriptionsOverviewSubscriptionActionRequestDto | +8 more -> superadmin-subscriptions-overview-constants.ts

export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_MODULE = 'superadmin-subscriptions-overview' as const;
export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_RESOURCE = 'SUBSCRIPTION' as const;
export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX = 'superadmin/subscriptions/overview' as const;

export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS = {
  VIEW: 'superadmin.subscriptions.overview.view',
  DETAIL: 'superadmin.subscriptions.overview.detail',
  CREATE: 'superadmin.subscriptions.overview.create',
  UPDATE: 'superadmin.subscriptions.overview.update',
  ACTION: 'superadmin.subscriptions.overview.action',
  HISTORY: 'superadmin.subscriptions.overview.history',
  WHATSAPP_DISPATCH: 'superadmin.subscriptions.overview.whatsapp_dispatch',
} as const;

export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS = {
  DEFAULT_PAGE: 1,
  MAX_PAGE: 10000,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  MAX_GRACE_PERIOD_DAYS: 60,
  MAX_BRANCHES_COUNT: 100,
  MAX_DISCOUNT_PERCENT: 100,
  MIN_TENANT_LENGTH: 2,
  MAX_TENANT_LENGTH: 100,
  MAX_COUPON_CODE_LENGTH: 40,
  MAX_SEARCH_LENGTH: 120,
  MAX_PLAN_LENGTH: 80,
  MAX_REASON_LENGTH: 500,
  MAX_BULK_RECIPIENTS: 200,
  MAX_TEMPLATE_KEY_LENGTH: 80,
  MAX_MESSAGE_LENGTH: 1000,
} as const;

export const SUPERADMIN_SUBSCRIPTIONS_LIFECYCLE_STATUSES = [
  'DRAFT',
  'TRIAL',
  'ACTIVE',
  'PAST_DUE',
  'GRACE_PERIOD',
  'SUSPENDED',
  'CANCELLED',
  'EXPIRED',
] as const;

export const SUPERADMIN_SUBSCRIPTIONS_DISPLAY_STATUSES = [
  'Active',
  'Trial',
  'Past Due',
  'Grace Period',
  'Suspended',
  'Cancelled',
  'Expired',
] as const;

export const SUPERADMIN_SUBSCRIPTIONS_BILLING_CYCLES = ['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY'] as const;
export const SUPERADMIN_SUBSCRIPTIONS_DISPLAY_CYCLES = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'] as const;
export const SUPERADMIN_SUBSCRIPTIONS_OVERDUE_STATUSES = ['PAST_DUE', 'GRACE_PERIOD'] as const;
