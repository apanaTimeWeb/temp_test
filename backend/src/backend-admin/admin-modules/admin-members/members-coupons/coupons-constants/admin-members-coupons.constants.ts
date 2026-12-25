// RESPONSIBILITY: Constants, allowlists, events, messages, and error codes for admin coupons.
// FLOW: controllers | services | exceptions | dto | mappers -> admin-members-coupons.constants.ts

export const ADMIN_MEMBERS_COUPONS_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_MEMBERS_COUPONS_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;
export const ADMIN_MEMBERS_COUPONS_EVENT_SCHEMA_VERSION = 1 as const;

export const COUPON_DISCOUNT_TYPES_DB = ['FLAT', 'PERCENT'] as const;
export const COUPON_DISCOUNT_TYPES_DTO = ['FLAT', 'PERCENT', 'PERCENTAGE'] as const;
export const COUPON_STATUSES = ['ACTIVE', 'EXPIRED', 'DISABLED'] as const;
export const COUPON_FORMATS = ['json', 'rag'] as const;

export const COUPON_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const COUPON_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const COUPON_INT4_MAX = 2_147_483_647;

export const ADMIN_MEMBERS_COUPONS_EVENTS = {
  CREATED: 'MEMBER.COUPON.CREATED',
  UPDATED: 'MEMBER.COUPON.UPDATED',
  DELETED: 'MEMBER.COUPON.DELETED',
} as const;

export const ADMIN_MEMBERS_COUPONS_MESSAGES = {
  LISTED: 'ADMIN.MEMBERS_COUPONS_LISTED',
  KPIS_RETRIEVED: 'ADMIN.MEMBERS_COUPONS_KPIS_RETRIEVED',
  CREATED: 'ADMIN.MEMBERS_COUPON_CREATED',
  UPDATED: 'ADMIN.MEMBERS_COUPON_UPDATED',
  DELETED: 'ADMIN.MEMBERS_COUPON_DELETED',
} as const;

export const ADMIN_MEMBERS_COUPONS_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_coupons.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.MEMBERS_COUPONS.UNAUTHORIZED', messageKey: 'errors.admin_members_coupons.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_COUPONS.NOT_FOUND', messageKey: 'errors.admin_members_coupons.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.MEMBERS_COUPONS.CONFLICT', messageKey: 'errors.admin_members_coupons.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_COUPONS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_coupons.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_COUPONS.TRANSACTION_FAILED', messageKey: 'errors.admin_members_coupons.transactionFailed' },
} as const;
