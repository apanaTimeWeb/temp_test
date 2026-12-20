// RESPONSIBILITY: Typed exception classes and safe error codes for subscriptions-active-subscribers.
// FLOW: Services | Repositories -> typed NestJS HttpExceptions -> CoreApiExceptionFilter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminActiveSubscribersForbiddenException extends ForbiddenException {
  constructor(message = 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminActiveSubscribersValidationException extends BadRequestException {
  constructor(message = 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminActiveSubscribersConflictException extends ConflictException {
  constructor(message = 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.CONFLICT') {
    super(message);
  }
}

export class SuperadminActiveSubscribersInternalException extends InternalServerErrorException {
  constructor(message = 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.INTERNAL_ERROR') {
    super(message);
  }
}
