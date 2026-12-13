// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-notifications-usage.
// FLOW: services/repositories -> superadmin-notifications-usage-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminNotificationsUsageForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'NOTIFICATIONS.USAGE.FORBIDDEN',
    message = 'Insufficient notification usage permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsUsageValidationException extends BadRequestException {
  constructor(
    errorCode = 'NOTIFICATIONS.USAGE.VALIDATION_FAILED',
    message = 'Invalid notification usage query parameters.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsUsageInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'NOTIFICATIONS.USAGE.INTERNAL_ERROR',
    message = 'Notification usage persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
