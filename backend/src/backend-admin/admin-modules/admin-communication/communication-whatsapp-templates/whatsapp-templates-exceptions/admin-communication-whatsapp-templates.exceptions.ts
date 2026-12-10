// RESPONSIBILITY: Typed exceptions for WhatsApp templates.
// FLOW: AdminCommunicationWhatsappTemplatesRepository | AdminCommunicationWhatsappTemplatesService -> AdminWhatsappTemplatesValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_WA_TEMPLATES_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';

export class AdminWhatsappTemplatesValidationException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminWhatsappTemplatesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.errorCode,
        message: ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminWhatsappTemplatesConflictException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.errorCode,
        message: detail ?? ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminWhatsappTemplatesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminWhatsappTemplatesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
