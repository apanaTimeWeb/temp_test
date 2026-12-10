// RESPONSIBILITY: Constants and error codes for member directory.
// FLOW: AdminMembersDirectoryCommandController | AdminMembersDirectoryQueryController | AdminMembersDirectoryValidationException -> admin-members-directory.constants.ts

export const ADMIN_MEMBERS_DIRECTORY_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_MEMBERS_DIRECTORY_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_directory.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_DIRECTORY.NOT_FOUND', messageKey: 'errors.admin_members_directory.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.MEMBERS_DIRECTORY.CONFLICT', messageKey: 'errors.admin_members_directory.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_DIRECTORY.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_directory.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_DIRECTORY.TRANSACTION_FAILED', messageKey: 'errors.admin_members_directory.transactionFailed' },
} as const;
