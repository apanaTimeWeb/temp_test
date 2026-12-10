// RESPONSIBILITY: Constants and error codes for member enquiries (CRM).
// FLOW: AdminMembersEnquiriesCommandController | AdminMembersEnquiriesQueryController | AdminMembersEnquiriesValidationException -> admin-members-enquiries.constants.ts

export const ADMIN_MEMBERS_ENQUIRIES_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_MEMBERS_ENQUIRIES_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_enquiries.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_ENQUIRIES.NOT_FOUND', messageKey: 'errors.admin_members_enquiries.notFound' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_ENQUIRIES.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_enquiries.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_ENQUIRIES.TRANSACTION_FAILED', messageKey: 'errors.admin_members_enquiries.transactionFailed' },
} as const;
