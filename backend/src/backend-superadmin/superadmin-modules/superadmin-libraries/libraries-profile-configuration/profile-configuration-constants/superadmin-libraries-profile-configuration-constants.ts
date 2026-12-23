// RESPONSIBILITY: Owner-local constants for libraries-profile-configuration.
// FLOW: SuperadminLibrariesProfileConfigurationAuthorizationService | SuperadminLibrariesProfileConfigurationException | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> superadmin-libraries-profile-configuration-constants.ts

export const SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS = Object.freeze({
  ROUTE_PREFIX: 'api/v1/superadmin/libraries/profile',
  MIN_NAME_LENGTH: 2,
  MAX_NAME_LENGTH: 120,
  MAX_EMAIL_LENGTH: 254,
  PHONE_REGEX: /^\+?[0-9() -]{7,24}$/,
  PASSWORD_NUMBER_REGEX: /[0-9]/,
  PASSWORD_SYMBOL_REGEX: /[^A-Za-z0-9]/,
  MAX_AVATAR_BYTES: 2 * 1024 * 1024,
  ERROR_CODES: Object.freeze({
    NOT_FOUND: 'PROFILE.CONFIGURATION.NOT_FOUND',
    VALIDATION_FAILED: 'VALIDATION.DTO.FAILED',
    UNAUTHORIZED: 'AUTH.TOKEN.INVALID',
    FORBIDDEN: 'AUTH.ROLE.FORBIDDEN',
    SESSION_NOT_FOUND: 'PROFILE.SESSION.NOT_FOUND',
    CURRENT_SESSION_LOCKED: 'PROFILE.SESSION.CURRENT_CANNOT_REVOKE',
    AVATAR_NOT_FOUND: 'PROFILE.AVATAR.NOT_FOUND',
    AVATAR_INVALID: 'PROFILE.AVATAR.INVALID',
  }),
});
