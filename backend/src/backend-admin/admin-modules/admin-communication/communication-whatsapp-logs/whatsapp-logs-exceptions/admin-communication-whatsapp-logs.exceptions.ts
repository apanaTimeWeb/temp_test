// RESPONSIBILITY: Typed exceptions with messageKey and field-level validationErrors for WhatsApp logs.
// FLOW: repositories | services -> admin-communication-whatsapp-logs.exceptions.ts -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_WA_LOGS_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';

export interface AdminWhatsappLogFieldError {
  readonly field: string;
  readonly message: string;
}

export class AdminWhatsappLogsValidationException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: AdminWhatsappLogFieldError[]) {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_WA_LOGS_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminWhatsappLogsUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_WA_LOGS_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_WA_LOGS_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_WA_LOGS_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminWhatsappLogsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_WA_LOGS_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_WA_LOGS_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_WA_LOGS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminWhatsappLogsConflictException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_WA_LOGS_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.CONFLICT.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_WA_LOGS_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_WA_LOGS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminWhatsappLogsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_WA_LOGS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminWhatsappLogsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_WA_LOGS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
