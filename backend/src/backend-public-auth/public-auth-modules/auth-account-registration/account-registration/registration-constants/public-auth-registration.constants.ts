// RESPONSIBILITY: Defines status enums, error codes, and domain events for account registration.
// FLOW: PublicAuthRegistrationConstants -> DTOs / Exceptions / Services / Repositories

/** Lifecycle status values for `public.public_auth_registrations`. */
export enum PublicAuthRegistrationStatus {
  PENDING_WIZARD = 'PENDING_WIZARD',
  COMPLETED = 'COMPLETED',
  EXPIRED = 'EXPIRED',
  REJECTED = 'REJECTED',
}

/** Machine-readable error codes and i18n keys for account registration. */
export const PUBLIC_AUTH_REGISTRATION_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.auth_account_registration.validationFailed',
  },
  EMAIL_ALREADY_REGISTERED: {
    error: 'CONFLICT',
    errorCode: 'AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED',
    messageKey: 'errors.auth_account_registration.emailAlreadyRegistered',
  },
  PHONE_ALREADY_REGISTERED: {
    error: 'CONFLICT',
    errorCode: 'AUTH.REGISTRATION.PHONE_ALREADY_REGISTERED',
    messageKey: 'errors.auth_account_registration.phoneAlreadyRegistered',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'AUTH.REGISTRATION.DATABASE_UNAVAILABLE',
    messageKey: 'errors.auth_account_registration.databaseUnavailable',
  },
} as const;

export const PUBLIC_AUTH_REGISTRATION_EVENTS = {
  CREATED: 'AUTH.REGISTRATION.CREATED',
} as const;
