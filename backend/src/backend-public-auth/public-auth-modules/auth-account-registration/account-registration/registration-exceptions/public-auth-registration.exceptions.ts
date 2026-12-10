// RESPONSIBILITY: Typed HTTP exceptions for account registration (Rule 6, Rule 64).
// FLOW: PublicAuthAccountRegistrationService -> Exceptions -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { PUBLIC_AUTH_REGISTRATION_ERRORS } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';

export class PublicAuthRegistrationValidationException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.messageKey,
        ...(fieldErrors ? { fieldErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class PublicAuthRegistrationEmailConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.EMAIL_ALREADY_REGISTERED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.EMAIL_ALREADY_REGISTERED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.EMAIL_ALREADY_REGISTERED.errorCode,
        message: 'AUTH.EMAIL_ALREADY_REGISTERED',
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class PublicAuthRegistrationPhoneConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.PHONE_ALREADY_REGISTERED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.PHONE_ALREADY_REGISTERED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.PHONE_ALREADY_REGISTERED.errorCode,
        message: 'AUTH.PHONE_ALREADY_REGISTERED',
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class PublicAuthRegistrationDatabaseUnavailableException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: 'AUTH.DATABASE_UNAVAILABLE',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class PublicAuthRegistrationIdempotencyConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.IDEMPOTENCY_CONFLICT.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
        message: 'AUTH.IDEMPOTENCY_CONFLICT',
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class PublicAuthRegistrationRoleProvisioningException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.ROLE_PROVISIONING_FAILED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.ROLE_PROVISIONING_FAILED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.ROLE_PROVISIONING_FAILED.errorCode,
        message: 'AUTH.ROLE_PROVISIONING_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class PublicAuthRegistrationTransactionFailedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.TRANSACTION_FAILED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.TRANSACTION_FAILED.errorCode,
        message: 'AUTH.REGISTRATION_TRANSACTION_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
