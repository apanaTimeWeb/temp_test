// RESPONSIBILITY: Typed exception classes and error codes for data-resilience-posture.
// FLOW: Service / Repository -> SuperadminDataResilience*Exception -> NestJS global exception filter

import { BadRequestException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';

export class SuperadminDataResilienceForbiddenException extends ForbiddenException {
  constructor(message = 'DATA_RESILIENCE.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminDataResilienceValidationException extends BadRequestException {
  constructor(message = 'DATA_RESILIENCE.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminDataResilienceInternalException extends InternalServerErrorException {
  constructor(message = 'DATA_RESILIENCE.INTERNAL_ERROR') {
    super(message);
  }
}
