// RESPONSIBILITY: Typed exceptions with messageKey and field-level validationErrors for member complaints.
// FLOW: repositories | services -> admin-communication-complaints.exceptions.ts -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_COMMUNICATION_COMPLAINTS_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';

export interface AdminComplaintFieldError {
  readonly field: string;
  readonly message: string;
}

export class AdminCommunicationComplaintsValidationException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: AdminComplaintFieldError[]) {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminCommunicationComplaintsUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminCommunicationComplaintsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminCommunicationComplaintsConflictException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.CONFLICT.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminCommunicationComplaintsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminCommunicationComplaintsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
