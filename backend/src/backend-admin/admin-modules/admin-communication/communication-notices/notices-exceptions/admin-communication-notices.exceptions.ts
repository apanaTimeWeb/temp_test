// RESPONSIBILITY: Typed exceptions with messageKey and field-level validationErrors for communication notices.
// FLOW: repositories | services -> admin-communication-notices.exceptions.ts -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_COMMUNICATION_NOTICES_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';

export interface AdminNoticeFieldError {
  readonly field: string;
  readonly message: string;
}

export class AdminCommunicationNoticesValidationException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: AdminNoticeFieldError[]) {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_NOTICES_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminCommunicationNoticesUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_NOTICES_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_COMMUNICATION_NOTICES_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_NOTICES_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminCommunicationNoticesForbiddenException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.FORBIDDEN.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_NOTICES_ERRORS.FORBIDDEN.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.FORBIDDEN.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.FORBIDDEN.errorCode,
        messageKey: ADMIN_COMMUNICATION_NOTICES_ERRORS.FORBIDDEN.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_NOTICES_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class AdminCommunicationNoticesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_NOTICES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminCommunicationNoticesConflictException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_NOTICES_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.CONFLICT.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_COMMUNICATION_NOTICES_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_NOTICES_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminCommunicationNoticesTooManyRequestsException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.BROADCAST_COOLDOWN.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_NOTICES_ERRORS.BROADCAST_COOLDOWN.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.BROADCAST_COOLDOWN.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.BROADCAST_COOLDOWN.errorCode,
        messageKey: ADMIN_COMMUNICATION_NOTICES_ERRORS.BROADCAST_COOLDOWN.messageKey,
        message: detail ?? ADMIN_COMMUNICATION_NOTICES_ERRORS.BROADCAST_COOLDOWN.messageKey,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

export class AdminCommunicationNoticesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_COMMUNICATION_NOTICES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminCommunicationNoticesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_COMMUNICATION_NOTICES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
