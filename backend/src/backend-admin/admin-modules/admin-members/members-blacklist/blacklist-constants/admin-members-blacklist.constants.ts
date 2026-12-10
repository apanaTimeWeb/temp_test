// RESPONSIBILITY: Constants and error codes for member blacklist.
// FLOW: AdminMembersBlacklistCommandController | AdminMembersBlacklistQueryController | AdminMembersBlacklistValidationException -> admin-members-blacklist.constants.ts

export const ADMIN_MEMBERS_BLACKLIST_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_MEMBERS_BLACKLIST_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_blacklist.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_BLACKLIST.NOT_FOUND', messageKey: 'errors.admin_members_blacklist.notFound' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_BLACKLIST.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_blacklist.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_BLACKLIST.TRANSACTION_FAILED', messageKey: 'errors.admin_members_blacklist.transactionFailed' },
} as const;
