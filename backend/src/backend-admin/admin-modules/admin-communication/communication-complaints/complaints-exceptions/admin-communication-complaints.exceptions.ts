// RESPONSIBILITY: Typed exceptions for member complaints.
// FLOW: AdminCommunicationComplaintsRepository | AdminCommunicationComplaintsService -> AdminCommunicationComplaintsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_COMMUNICATION_COMPLAINTS_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';

export class AdminCommunicationComplaintsValidationException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminCommunicationComplaintsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.errorCode,
        message: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminCommunicationComplaintsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminCommunicationComplaintsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_COMMUNICATION_COMPLAINTS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
