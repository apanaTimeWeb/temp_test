// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-notifications-overview-dispatch.
// FLOW: services/repositories -> superadmin-notifications-overview-dispatch-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminNotificationsOverviewDispatchForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'NOTIFICATIONS.DISPATCH.FORBIDDEN',
    message = 'Insufficient notification dispatch permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsOverviewDispatchValidationException extends BadRequestException {
  constructor(
    errorCode = 'NOTIFICATIONS.DISPATCH.VALIDATION_FAILED',
    message = 'Invalid notification dispatch request.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsOverviewDispatchNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'NOTIFICATIONS.DISPATCH.NOT_FOUND',
    message = 'Notification dispatch record was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsOverviewDispatchInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'NOTIFICATIONS.DISPATCH.INTERNAL_ERROR',
    message = 'Notification dispatch persistence operation failed.',
  ) {
    super({ errorCode, message });
  }
}
