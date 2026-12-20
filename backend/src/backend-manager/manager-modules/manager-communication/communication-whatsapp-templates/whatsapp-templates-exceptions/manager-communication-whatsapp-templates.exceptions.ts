// RESPONSIBILITY: Typed exceptions for manager WhatsApp templates.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_WHATSAPP_TEMPLATES_ERRORS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';

export class ManagerCommunicationWhatsappTemplatesValidationException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_TEMPLATES_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_WHATSAPP_TEMPLATES_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_WHATSAPP_TEMPLATES_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_WHATSAPP_TEMPLATES_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerCommunicationWhatsappTemplatesForbiddenException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_TEMPLATES_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_WHATSAPP_TEMPLATES_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_WHATSAPP_TEMPLATES_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_WHATSAPP_TEMPLATES_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerCommunicationWhatsappTemplatesNotFoundException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_TEMPLATES_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_WHATSAPP_TEMPLATES_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_WHATSAPP_TEMPLATES_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_WHATSAPP_TEMPLATES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerCommunicationWhatsappTemplatesConflictException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_TEMPLATES_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_WHATSAPP_TEMPLATES_ERRORS.CONFLICT.error,
        errorCode: MANAGER_WHATSAPP_TEMPLATES_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_WHATSAPP_TEMPLATES_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerCommunicationWhatsappTemplatesDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_WHATSAPP_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_WHATSAPP_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_WHATSAPP_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerCommunicationWhatsappTemplatesTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_WHATSAPP_TEMPLATES_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_WHATSAPP_TEMPLATES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_WHATSAPP_TEMPLATES_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_WHATSAPP_TEMPLATES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
