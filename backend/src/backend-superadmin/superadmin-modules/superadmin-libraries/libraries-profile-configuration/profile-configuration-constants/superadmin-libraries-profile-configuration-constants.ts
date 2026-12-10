// RESPONSIBILITY: Owner-local constants for libraries-profile-configuration.
// FLOW: SuperadminLibrariesProfileConfigurationAuthorizationService | SuperadminLibrariesProfileConfigurationException | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> superadmin-libraries-profile-configuration-constants.ts

export const SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS = Object.freeze({
  ROUTE_PREFIX: 'api/v1/superadmin/libraries/profile',
  MIN_NAME_LENGTH: 2,
  MAX_NAME_LENGTH: 120,
  MAX_EMAIL_LENGTH: 254,
  PHONE_REGEX: /^\+?[0-9() -]{7,24}$/,
  ERROR_CODES: Object.freeze({
    NOT_FOUND: 'PROFILE.CONFIGURATION.NOT_FOUND',
    VALIDATION_FAILED: 'VALIDATION.DTO.FAILED',
    UNAUTHORIZED: 'AUTH.TOKEN.INVALID',
    FORBIDDEN: 'AUTH.ROLE.FORBIDDEN',
  }),
});
