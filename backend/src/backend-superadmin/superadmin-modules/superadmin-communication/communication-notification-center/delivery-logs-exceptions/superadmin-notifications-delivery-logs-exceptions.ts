// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-notifications-delivery-logs.
// FLOW: services/repositories -> superadmin-notifications-delivery-logs-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminNotificationsDeliveryLogsForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'NOTIFICATIONS.DELIVERY_LOGS.FORBIDDEN',
    message = 'Insufficient notification delivery logs permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsDeliveryLogsValidationException extends BadRequestException {
  constructor(
    errorCode = 'NOTIFICATIONS.DELIVERY_LOGS.VALIDATION_FAILED',
    message = 'Invalid notification delivery log query.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsDeliveryLogsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'NOTIFICATIONS.DELIVERY_LOGS.INTERNAL_ERROR',
    message = 'Notification delivery logs persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
