// RESPONSIBILITY: Typed exceptions for communication notices.
// FLOW: AdminCommunicationNoticesRepository | AdminCommunicationNoticesService -> AdminCommunicationNoticesValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_COMMUNICATION_NOTICES_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';

export class AdminCommunicationNoticesValidationException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminCommunicationNoticesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.errorCode,
        message: ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminCommunicationNoticesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminCommunicationNoticesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
