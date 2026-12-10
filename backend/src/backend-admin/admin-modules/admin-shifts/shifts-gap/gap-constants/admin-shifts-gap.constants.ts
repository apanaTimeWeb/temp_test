// RESPONSIBILITY: Constants and rate-tier for shifts gap analytics.
// FLOW: AdminShiftsGapQueryController | AdminShiftsGapValidationException -> admin-shifts-gap.constants.ts

export const ADMIN_SHIFTS_GAP_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_SHIFTS_GAP_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_shifts_gap.validationFailed' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SHIFTS_GAP.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_shifts_gap.databaseUnavailable' },
  QUERY_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SHIFTS_GAP.QUERY_FAILED', messageKey: 'errors.admin_shifts_gap.queryFailed' },
} as const;
