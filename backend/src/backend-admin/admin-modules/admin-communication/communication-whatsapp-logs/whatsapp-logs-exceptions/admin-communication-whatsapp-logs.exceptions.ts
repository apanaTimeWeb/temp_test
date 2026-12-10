// RESPONSIBILITY: Typed exceptions for WhatsApp dispatch logs.
// FLOW: AdminCommunicationWhatsappLogsRepository | AdminCommunicationWhatsappLogsService -> AdminWhatsappLogsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_WA_LOGS_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';

export class AdminWhatsappLogsValidationException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminWhatsappLogsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.NOT_FOUND.errorCode,
        message: ADMIN_WA_LOGS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminWhatsappLogsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminWhatsappLogsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
