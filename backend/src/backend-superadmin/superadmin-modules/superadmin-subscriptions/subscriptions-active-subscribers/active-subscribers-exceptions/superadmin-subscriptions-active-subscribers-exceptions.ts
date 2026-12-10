// RESPONSIBILITY: Superadmin module artifact for superadmin-subscriptions-active-subscribers-exceptions.ts.
import { BadRequestException, ForbiddenException } from '@nestjs/common';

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
