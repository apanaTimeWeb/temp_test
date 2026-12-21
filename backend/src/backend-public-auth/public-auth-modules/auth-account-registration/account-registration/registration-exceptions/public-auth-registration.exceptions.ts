// RESPONSIBILITY: Typed HTTP exceptions for account registration (Rule 6, Rule 64, Rule 98).
// FLOW: PublicAuthAccountRegistrationService -> Exceptions -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { PUBLIC_AUTH_REGISTRATION_ERRORS } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';

import type { ValidationErrorItem } from '@/core/types/api-response.types.js';

function toValidationErrors(fieldErrors?: Record<string, string[]>): ValidationErrorItem[] | undefined {
  if (!fieldErrors) return undefined;
  const items: ValidationErrorItem[] = [];
  for (const [field, messages] of Object.entries(fieldErrors)) {
    for (const message of messages) {
      if (message.trim().length > 0) items.push({ field, message });
    }
  }
  return items.length > 0 ? items : undefined;
}

/** Raised when signup DTO, sanitized bounds, or idempotency headers fail validation (400). */
export class PublicAuthRegistrationValidationException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    const validationErrors = toValidationErrors(fieldErrors);
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? 'AUTH.VALIDATION_FAILED',
        ...(fieldErrors ? { fieldErrors } : {}),
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Raised when normalized email already exists in `public.users` (409). */
export class PublicAuthRegistrationEmailConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.EMAIL_ALREADY_REGISTERED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.EMAIL_ALREADY_REGISTERED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.EMAIL_ALREADY_REGISTERED.errorCode,
        messageKey: PUBLIC_AUTH_REGISTRATION_ERRORS.EMAIL_ALREADY_REGISTERED.messageKey,
        message: 'AUTH.EMAIL_ALREADY_REGISTERED',
      },
      HttpStatus.CONFLICT,
    );
  }
}

/** Raised when normalized phone already exists in `public.users` (409). */
export class PublicAuthRegistrationPhoneConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.PHONE_ALREADY_REGISTERED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.PHONE_ALREADY_REGISTERED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.PHONE_ALREADY_REGISTERED.errorCode,
        messageKey: PUBLIC_AUTH_REGISTRATION_ERRORS.PHONE_ALREADY_REGISTERED.messageKey,
        message: 'AUTH.PHONE_ALREADY_REGISTERED',
      },
      HttpStatus.CONFLICT,
    );
  }
}

/** Raised when MASTER_DB DataSource is missing or uninitialized (503). */
export class PublicAuthRegistrationDatabaseUnavailableException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: PUBLIC_AUTH_REGISTRATION_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: 'AUTH.DATABASE_UNAVAILABLE',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

/** Raised when an Idempotency-Key is reused with a different registration payload (409). */
export class PublicAuthRegistrationIdempotencyConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.IDEMPOTENCY_CONFLICT.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
        messageKey: PUBLIC_AUTH_REGISTRATION_ERRORS.IDEMPOTENCY_CONFLICT.messageKey,
        message: 'AUTH.IDEMPOTENCY_CONFLICT',
      },
      HttpStatus.CONFLICT,
    );
  }
}

/** Raised when the authoritative `admin` role row is missing from MASTER_DB (500). */
export class PublicAuthRegistrationRoleProvisioningException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.ROLE_PROVISIONING_FAILED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.ROLE_PROVISIONING_FAILED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.ROLE_PROVISIONING_FAILED.errorCode,
        messageKey: PUBLIC_AUTH_REGISTRATION_ERRORS.ROLE_PROVISIONING_FAILED.messageKey,
        message: 'AUTH.ROLE_PROVISIONING_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

/** Raised when the registration database transaction fails unexpectedly (500). */
export class PublicAuthRegistrationTransactionFailedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.TRANSACTION_FAILED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: PUBLIC_AUTH_REGISTRATION_ERRORS.TRANSACTION_FAILED.messageKey,
        message: 'AUTH.REGISTRATION_TRANSACTION_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
