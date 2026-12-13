// RESPONSIBILITY: Typed exception classes and error codes for data-archival-retention-policy.
// FLOW: Service / Repository -> SuperadminDataArchivalRetentionPolicy*Exception -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminDataArchivalRetentionPolicyForbiddenException extends ForbiddenException {
  constructor(message = 'DATA_ARCHIVAL.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminDataArchivalRetentionPolicyValidationException extends BadRequestException {
  constructor(message = 'DATA_ARCHIVAL.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminDataArchivalRetentionPolicyNotFoundException extends NotFoundException {
  constructor(resourceId: string) {
    super(`DATA_ARCHIVAL.NOT_FOUND:${resourceId}`);
  }
}

export class SuperadminDataArchivalRetentionPolicyInternalException extends InternalServerErrorException {
  constructor(message = 'DATA_ARCHIVAL.INTERNAL_ERROR') {
    super(message);
  }
}
