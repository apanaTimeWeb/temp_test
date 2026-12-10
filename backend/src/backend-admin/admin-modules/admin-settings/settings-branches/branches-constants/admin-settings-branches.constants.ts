// RESPONSIBILITY: Constants and error codes for admin branch settings.
// FLOW: AdminSettingsBranchesCommandController | AdminSettingsBranchesQueryController | AdminSettingsBranchesValidationException -> admin-settings-branches.constants.ts

export const ADMIN_SETTINGS_BRANCHES_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_SETTINGS_BRANCHES_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_settings_branches.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SETTINGS_BRANCHES.NOT_FOUND', messageKey: 'errors.admin_settings_branches.notFound' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SETTINGS_BRANCHES.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_settings_branches.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SETTINGS_BRANCHES.TRANSACTION_FAILED', messageKey: 'errors.admin_settings_branches.transactionFailed' },
} as const;
