// RESPONSIBILITY: Constants and error codes for admin membership plans.
// FLOW: AdminMembersPlansCommandController | AdminMembersPlansQueryController | AdminMembersPlansValidationException -> admin-members-plans.constants.ts

export const ADMIN_MEMBERS_PLANS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_MEMBERS_PLANS_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_plans.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_PLANS.NOT_FOUND', messageKey: 'errors.admin_members_plans.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.MEMBERS_PLANS.CONFLICT', messageKey: 'errors.admin_members_plans.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_PLANS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_plans.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_PLANS.TRANSACTION_FAILED', messageKey: 'errors.admin_members_plans.transactionFailed' },
} as const;
