// RESPONSIBILITY: Typed exceptions with errorCode, messageKey, and validationErrors for WhatsApp templates.
// FLOW: repositories | service -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_WA_TEMPLATES_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';

import type { AdminWhatsappTemplateValidationError } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-types/admin-communication-whatsapp-templates.types.js';

export class AdminWhatsappTemplatesUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_WA_TEMPLATES_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_WA_TEMPLATES_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_WA_TEMPLATES_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminWhatsappTemplatesValidationException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: AdminWhatsappTemplateValidationError[]) {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_WA_TEMPLATES_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminWhatsappTemplatesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_WA_TEMPLATES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminWhatsappTemplatesConflictException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_WA_TEMPLATES_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminWhatsappTemplatesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_WA_TEMPLATES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminWhatsappTemplatesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_WA_TEMPLATES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
