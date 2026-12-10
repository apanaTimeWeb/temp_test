// RESPONSIBILITY: Typed exceptions for manager member complaints.
// FLOW: ManagerCommunicationComplaintsRepository | ManagerCommunicationComplaintsService -> ManagerCommunicationComplaintsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_COMPLAINTS_ERRORS } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';

export class ManagerCommunicationComplaintsValidationException extends HttpException {
  readonly errorCode = MANAGER_COMPLAINTS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_COMPLAINTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_COMPLAINTS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_COMPLAINTS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerCommunicationComplaintsNotFoundException extends HttpException {
  readonly errorCode = MANAGER_COMPLAINTS_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_COMPLAINTS_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_COMPLAINTS_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_COMPLAINTS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerCommunicationComplaintsDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerCommunicationComplaintsTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_COMPLAINTS_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_COMPLAINTS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_COMPLAINTS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_COMPLAINTS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
