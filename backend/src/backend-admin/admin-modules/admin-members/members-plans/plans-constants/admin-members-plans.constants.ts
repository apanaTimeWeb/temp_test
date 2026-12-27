// RESPONSIBILITY: Constants, allowlists, messages, and error codes for admin membership plans.
// FLOW: controllers | services | exceptions | dto | mappers -> admin-members-plans.constants.ts

export const ADMIN_MEMBERS_PLANS_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_MEMBERS_PLANS_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_MEMBERS_PLANS_EVENT_SCHEMA_VERSION = 1 as const;

export const PLAN_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export const PLAN_SHIFT_SELECTION_MODES = ['ALL_SHIFTS', 'ANY_ONE', 'ALL_COMBO', 'ANY_SUBSET'] as const;
export type PlanShiftSelectionMode = (typeof PLAN_SHIFT_SELECTION_MODES)[number];
export const PLAN_FORMATS = ['json', 'rag'] as const;
export const PLAN_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const PLAN_CURRENCY_RE = /^[A-Z]{3}$/;
export const PLAN_INT4_MAX = 2147483647;

export const ADMIN_MEMBERS_PLANS_MESSAGES = {
  LISTED: 'ADMIN.MEMBERS_PLANS_LISTED',
  KPIS_RETRIEVED: 'ADMIN.MEMBERS_PLANS_KPIS_RETRIEVED',
  CREATED: 'ADMIN.MEMBERS_PLAN_CREATED',
  UPDATED: 'ADMIN.MEMBERS_PLAN_UPDATED',
  DELETED: 'ADMIN.MEMBERS_PLAN_DELETED',
  PRICING_RULES_RETRIEVED: 'ADMIN.MEMBERS_PRICING_RULES_RETRIEVED',
  PRICING_RULES_SAVED: 'ADMIN.MEMBERS_PRICING_RULES_SAVED',
  SHIFTS_LISTED: 'ADMIN.MEMBERS_PLANS_SHIFTS_LISTED',
} as const;

export const ADMIN_MEMBERS_PLANS_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_plans.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.MEMBERS_PLANS.UNAUTHORIZED', messageKey: 'errors.admin_members_plans.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_PLANS.NOT_FOUND', messageKey: 'errors.admin_members_plans.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.MEMBERS_PLANS.CONFLICT', messageKey: 'errors.admin_members_plans.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_PLANS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_plans.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_PLANS.TRANSACTION_FAILED', messageKey: 'errors.admin_members_plans.transactionFailed' },
} as const;
