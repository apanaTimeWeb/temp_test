// RESPONSIBILITY: Defines status enums, error codes, and domain events for account registration.
// FLOW: PublicAuthRegistrationConstants -> DTOs / Exceptions / Services / Repositories

/** Centralized public-auth rate-limit tier identifier (ISSUE-132). */
export const PUBLIC_AUTH_REGISTRATION_RATE_TIER = 'PUBLIC_AUTH_STRICT' as const;

/** Lifecycle status values matching `CHK_public_auth_registrations_status` in `public.public_auth_registrations`. */
export enum PublicAuthRegistrationStatus {
  PENDING_WIZARD = 'PENDING_WIZARD',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export const PUBLIC_AUTH_REGISTRATION_AUDIT_ACTION = 'AUTH.REGISTRATION.CREATED' as const;
export const PUBLIC_AUTH_REGISTRATION_DEFAULT_ACTOR_ROLE = 'ADMIN' as const;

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
  IDEMPOTENCY_CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT',
    messageKey: 'errors.auth_account_registration.idempotencyConflict',
  },
  ROLE_PROVISIONING_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'AUTH.REGISTRATION.ROLE_PROVISIONING_FAILED',
    messageKey: 'errors.auth_account_registration.roleProvisioningFailed',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'AUTH.REGISTRATION.TRANSACTION_FAILED',
    messageKey: 'errors.auth_account_registration.transactionFailed',
  },
} as const;

export const PUBLIC_AUTH_REGISTRATION_EVENTS = {
  CREATED: 'AUTH.REGISTRATION.CREATED',
} as const;
