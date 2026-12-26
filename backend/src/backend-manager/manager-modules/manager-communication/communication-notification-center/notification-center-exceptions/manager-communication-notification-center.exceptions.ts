// RESPONSIBILITY: Typed exceptions for manager notification center.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_NOTIFICATION_CENTER_ERRORS } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';

export class ManagerCommunicationNotificationUnauthorizedException extends HttpException {
  readonly errorCode = MANAGER_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.error,
        errorCode: MANAGER_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.errorCode,
        message: detail ?? MANAGER_NOTIFICATION_CENTER_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class ManagerCommunicationNotificationValidationException extends HttpException {
  readonly errorCode = MANAGER_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_NOTIFICATION_CENTER_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerCommunicationNotificationForbiddenException extends HttpException {
  readonly errorCode = MANAGER_NOTIFICATION_CENTER_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_NOTIFICATION_CENTER_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_NOTIFICATION_CENTER_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_NOTIFICATION_CENTER_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerCommunicationNotificationNotFoundException extends HttpException {
  readonly errorCode = MANAGER_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_NOTIFICATION_CENTER_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerCommunicationNotificationConflictException extends HttpException {
  readonly errorCode = MANAGER_NOTIFICATION_CENTER_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_NOTIFICATION_CENTER_ERRORS.CONFLICT.error,
        errorCode: MANAGER_NOTIFICATION_CENTER_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_NOTIFICATION_CENTER_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerCommunicationNotificationDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_NOTIFICATION_CENTER_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerCommunicationNotificationTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_NOTIFICATION_CENTER_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
