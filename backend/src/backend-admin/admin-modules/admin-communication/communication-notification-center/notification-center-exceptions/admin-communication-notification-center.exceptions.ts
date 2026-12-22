// RESPONSIBILITY: Typed exceptions with messageKey and field-level validationErrors for notification center.
// FLOW: repositories | services -> admin-communication-notification-center.exceptions.ts -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_NOTIFICATION_CENTER_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';

export interface AdminNotificationFieldError {
  readonly field: string;
  readonly message: string;
}

export class AdminNotificationCenterValidationException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: AdminNotificationFieldError[]) {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminNotificationCenterUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminNotificationCenterNotFoundException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminNotificationCenterConflictException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_NOTIFICATION_CENTER_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.CONFLICT.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_NOTIFICATION_CENTER_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_NOTIFICATION_CENTER_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminNotificationCenterDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminNotificationCenterTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
