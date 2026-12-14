// RESPONSIBILITY: Constants for api-rate-limits-policy: route prefixes, permissions, plan codes, and error codes.
// FLOW: Controllers / Services / Repositories -> superadmin-api-rate-limits-policy-constants

export const SUPERADMIN_API_RATE_LIMITS_POLICY_ROUTE_PREFIXES = [
  'superadmin/api-rate-limits/policy',
  'api/v1/superadmin/api-rate-limits/policy',
  'superadmin/integrations/rate-limits',
  'api/v1/superadmin/integrations/rate-limits',
] as const;

export const SUPERADMIN_API_RATE_LIMITS_POLICY_PERMISSIONS = {
  VIEW: 'superadmin.api_rate_limits.view',
  MANAGE: 'superadmin.api_rate_limits.manage',
} as const;

export const SUPERADMIN_API_RATE_LIMITS_PLAN_CODES = ['STARTER', 'PRO', 'ENTERPRISE'] as const;
export type SuperadminApiRateLimitPlanCode = (typeof SUPERADMIN_API_RATE_LIMITS_PLAN_CODES)[number];

export const SUPERADMIN_API_RATE_LIMITS_POLICY_ERRORS = {
  FORBIDDEN: 'API_RATE_LIMITS.FORBIDDEN',
  VALIDATION: 'API_RATE_LIMITS.VALIDATION_FAILED',
  INTERNAL: 'API_RATE_LIMITS.INTERNAL_ERROR',
} as const;
