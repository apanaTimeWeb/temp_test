// RESPONSIBILITY: Typed exceptions for manager WhatsApp delivery logs.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_WHATSAPP_LOGS_ERRORS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';

export class ManagerCommunicationWhatsappLogsValidationException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_LOGS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_WHATSAPP_LOGS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_WHATSAPP_LOGS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_WHATSAPP_LOGS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerCommunicationWhatsappLogsForbiddenException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_LOGS_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_WHATSAPP_LOGS_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_WHATSAPP_LOGS_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_WHATSAPP_LOGS_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerCommunicationWhatsappLogsNotFoundException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_LOGS_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_WHATSAPP_LOGS_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_WHATSAPP_LOGS_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_WHATSAPP_LOGS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerCommunicationWhatsappLogsConflictException extends HttpException {
  readonly errorCode: string;

  constructor(detail?: string, errorCode?: string) {
    const resolvedCode = errorCode ?? MANAGER_WHATSAPP_LOGS_ERRORS.CONFLICT.errorCode;
    super(
      {
        error: MANAGER_WHATSAPP_LOGS_ERRORS.CONFLICT.error,
        errorCode: resolvedCode,
        message: detail ?? resolvedCode,
      },
      HttpStatus.CONFLICT,
    );
    this.errorCode = resolvedCode;
  }
}

export class ManagerCommunicationWhatsappLogsDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_LOGS_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_WHATSAPP_LOGS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_WHATSAPP_LOGS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_WHATSAPP_LOGS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerCommunicationWhatsappLogsTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_LOGS_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_WHATSAPP_LOGS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_WHATSAPP_LOGS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_WHATSAPP_LOGS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
