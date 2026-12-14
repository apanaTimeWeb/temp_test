// RESPONSIBILITY: Typed exception classes and error codes for subscriptions-overview.
// FLOW: SuperadminSubscriptionsOverviewAuthorizationService | SuperadminSubscriptionsOverviewSubscriptionActionService | SuperadminSubscriptionsOverviewSubscriptionCreateService | SuperadminSubscriptionsOverviewSubscriptionHistoryService | +2 more -> SuperadminSubscriptionsOverviewForbiddenException -> HTTP error mapping

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSubscriptionsOverviewForbiddenException extends ForbiddenException {
  constructor(message = 'SUBSCRIPTIONS.OVERVIEW.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminSubscriptionsOverviewNotFoundException extends NotFoundException {
  constructor(subscriptionId: string) {
    super(`SUBSCRIPTIONS.OVERVIEW.NOT_FOUND:${subscriptionId}`);
  }
}

export class SuperadminSubscriptionsOverviewValidationException extends BadRequestException {
  constructor(message = 'SUBSCRIPTIONS.OVERVIEW.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminSubscriptionsOverviewConflictException extends ConflictException {
  constructor(message = 'SUBSCRIPTIONS.OVERVIEW.CONFLICT') {
    super(message);
  }
}

export class SuperadminSubscriptionsOverviewInternalException extends InternalServerErrorException {
  constructor(message = 'SUBSCRIPTIONS.OVERVIEW.INTERNAL_ERROR') {
    super(message);
  }
}
