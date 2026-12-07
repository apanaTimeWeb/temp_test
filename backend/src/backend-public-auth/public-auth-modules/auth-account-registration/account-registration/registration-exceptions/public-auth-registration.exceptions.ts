// RESPONSIBILITY: Typed HTTP exceptions for account registration (Rule 6, Rule 64).
// FLOW: PublicAuthAccountRegistrationService -> Exceptions -> ApiFailure
import { HttpException, HttpStatus } from '@nestjs/common';
import { PUBLIC_AUTH_REGISTRATION_ERRORS } from '../registration-constants/public-auth-registration.constants.ts';

export class PublicAuthRegistrationValidationException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.error,
        errorCode: PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? PUBLIC_AUTH_REGISTRATION_ERRORS.VALIDATION_FAILED.messageKey,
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
