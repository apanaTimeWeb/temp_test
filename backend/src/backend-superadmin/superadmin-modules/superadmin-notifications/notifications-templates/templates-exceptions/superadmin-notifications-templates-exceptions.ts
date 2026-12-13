// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-notifications-templates.
// FLOW: services/repositories -> superadmin-notifications-templates-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminNotificationsTemplatesForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'NOTIFICATIONS.TEMPLATES.FORBIDDEN',
    message = 'Insufficient notification templates permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsTemplatesValidationException extends BadRequestException {
  constructor(
    errorCode = 'NOTIFICATIONS.TEMPLATES.VALIDATION_FAILED',
    message = 'Invalid notification template request.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsTemplatesConflictException extends ConflictException {
  constructor(
    errorCode = 'NOTIFICATIONS.TEMPLATES.CONFLICT',
    message = 'Notification template identifier mismatch.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminNotificationsTemplatesInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'NOTIFICATIONS.TEMPLATES.INTERNAL_ERROR',
    message = 'Notification templates persistence operation failed.',
  ) {
    super({ errorCode, message });
  }
}
