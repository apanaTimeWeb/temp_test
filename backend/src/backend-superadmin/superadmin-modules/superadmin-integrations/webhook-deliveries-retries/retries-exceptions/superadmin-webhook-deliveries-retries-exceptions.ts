// RESPONSIBILITY: Typed exception classes for superadmin-webhook-deliveries-retries.
// FLOW: Service/Repository -> SuperadminWebhookDeliveriesRetries*Exception -> HTTP error mapping

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminWebhookDeliveriesRetriesForbiddenException extends ForbiddenException {
  constructor(message = 'WEBHOOK_DELIVERIES.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminWebhookDeliveriesRetriesNotFoundException extends NotFoundException {
  constructor(deliveryId: string) {
    super(`WEBHOOK_DELIVERIES.NOT_FOUND:${deliveryId}`);
  }
}

export class SuperadminWebhookDeliveriesRetriesValidationException extends BadRequestException {
  constructor(message = 'WEBHOOK_DELIVERIES.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminWebhookDeliveriesRetriesConflictException extends ConflictException {
  constructor(message = 'WEBHOOK_DELIVERIES.CONFLICT') {
    super(message);
  }
}

export class SuperadminWebhookDeliveriesRetriesInternalException extends InternalServerErrorException {
  constructor(message = 'WEBHOOK_DELIVERIES.INTERNAL_ERROR') {
    super(message);
  }
}
