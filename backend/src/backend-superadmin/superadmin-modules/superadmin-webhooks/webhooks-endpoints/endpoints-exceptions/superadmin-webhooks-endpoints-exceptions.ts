// RESPONSIBILITY: Typed exception classes for superadmin-webhooks-endpoints.
// FLOW: Service/Repository -> SuperadminWebhooksEndpoints*Exception -> HTTP error mapping

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminWebhooksEndpointsForbiddenException extends ForbiddenException {
  constructor(message = 'WEBHOOKS.ENDPOINTS.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminWebhooksEndpointsNotFoundException extends NotFoundException {
  constructor(webhookId: string) {
    super(`WEBHOOKS.ENDPOINTS.NOT_FOUND:${webhookId}`);
  }
}

export class SuperadminWebhooksEndpointsValidationException extends BadRequestException {
  constructor(message = 'WEBHOOKS.ENDPOINTS.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminWebhooksEndpointsInternalException extends InternalServerErrorException {
  constructor(message = 'WEBHOOKS.ENDPOINTS.INTERNAL_ERROR') {
    super(message);
  }
}
