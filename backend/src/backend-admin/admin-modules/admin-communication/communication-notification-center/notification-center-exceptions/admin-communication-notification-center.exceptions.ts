// RESPONSIBILITY: Typed exceptions for notification center.
// FLOW: AdminCommunicationNotificationCenterRepository | AdminCommunicationNotificationCenterService -> AdminNotificationCenterValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_NOTIFICATION_CENTER_ERRORS } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';

export class AdminNotificationCenterValidationException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminNotificationCenterNotFoundException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.errorCode,
        message: ADMIN_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminNotificationCenterDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminNotificationCenterTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
