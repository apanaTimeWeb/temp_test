// RESPONSIBILITY: Constants and error codes for admin coupons.
// FLOW: AdminMembersCouponsCommandController | AdminMembersCouponsQueryController | AdminMembersCouponsValidationException -> admin-members-coupons.constants.ts

export const ADMIN_MEMBERS_COUPONS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_MEMBERS_COUPONS_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_coupons.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_COUPONS.NOT_FOUND', messageKey: 'errors.admin_members_coupons.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.MEMBERS_COUPONS.CONFLICT', messageKey: 'errors.admin_members_coupons.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_COUPONS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_coupons.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_COUPONS.TRANSACTION_FAILED', messageKey: 'errors.admin_members_coupons.transactionFailed' },
} as const;
