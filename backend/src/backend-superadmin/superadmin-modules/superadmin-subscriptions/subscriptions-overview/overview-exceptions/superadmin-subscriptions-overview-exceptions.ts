// RESPONSIBILITY: Superadmin module artifact for superadmin-subscriptions-overview-exceptions.ts.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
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
