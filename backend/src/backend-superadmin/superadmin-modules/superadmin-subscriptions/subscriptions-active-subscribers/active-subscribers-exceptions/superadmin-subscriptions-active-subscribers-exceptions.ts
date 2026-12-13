// RESPONSIBILITY: Typed exception classes and error codes for subscriptions-active-subscribers.
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService | SuperadminSubscriptionsActiveSubscribersAuthorizationService | SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService -> SuperadminActiveSubscribersForbiddenException -> HTTP error mapping

import { BadRequestException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';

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

export class SuperadminActiveSubscribersInternalException extends InternalServerErrorException {
  constructor(message = 'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.INTERNAL_ERROR') {
    super(message);
  }
}
