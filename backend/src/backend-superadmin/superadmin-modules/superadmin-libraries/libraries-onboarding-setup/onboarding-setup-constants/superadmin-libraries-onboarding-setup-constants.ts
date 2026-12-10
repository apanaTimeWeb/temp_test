// RESPONSIBILITY: Owner-local constants for libraries-onboarding-setup.
// FLOW: SuperadminLibrariesOnboardingSetupAuthorizationService | SuperadminLibrariesOnboardingSetupException | SuperadminLibrariesOnboardingSetupOnboardingSaveService -> superadmin-libraries-onboarding-setup-constants.ts

export const SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS = Object.freeze({
  ROUTE_PREFIX: 'api/v1/superadmin/libraries/onboarding',
  MAX_STEPS: 4,
  MIN_SEATS: 1,
  MAX_SEATS: 9999,
  SEAT_PREFIX_MAX_LENGTH: 3,
  ERROR_CODES: Object.freeze({
    NOT_FOUND: 'ONBOARDING.DRAFT.NOT_FOUND',
    VALIDATION_FAILED: 'VALIDATION.DTO.FAILED',
    UNAUTHORIZED: 'AUTH.TOKEN.INVALID',
    FORBIDDEN: 'AUTH.ROLE.FORBIDDEN',
  }),
});
