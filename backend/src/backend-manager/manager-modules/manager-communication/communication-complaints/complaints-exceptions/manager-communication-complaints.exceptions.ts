// RESPONSIBILITY: Typed HTTP exceptions for manager member complaints (Rule 64).
// FLOW: repositories | service -> ManagerCommunicationComplaints*Exception -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_COMPLAINTS_ERRORS } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';

export class ManagerCommunicationComplaintsValidationException extends HttpException {
  readonly errorCode = MANAGER_COMPLAINTS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_COMPLAINTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_COMPLAINTS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_COMPLAINTS_ERRORS.VALIDATION_FAILED.message,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerCommunicationComplaintsForbiddenException extends HttpException {
  readonly errorCode = MANAGER_COMPLAINTS_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_COMPLAINTS_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_COMPLAINTS_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_COMPLAINTS_ERRORS.FORBIDDEN.message,
      },
      HttpStatus.FORBIDDEN,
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
        message: detail ?? MANAGER_COMPLAINTS_ERRORS.NOT_FOUND.message,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerCommunicationComplaintsConflictException extends HttpException {
  readonly errorCode = MANAGER_COMPLAINTS_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_COMPLAINTS_ERRORS.CONFLICT.error,
        errorCode: MANAGER_COMPLAINTS_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_COMPLAINTS_ERRORS.CONFLICT.message,
      },
      HttpStatus.CONFLICT,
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
        message: MANAGER_COMPLAINTS_ERRORS.DATABASE_UNAVAILABLE.message,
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
        message: MANAGER_COMPLAINTS_ERRORS.TRANSACTION_FAILED.message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
