// RESPONSIBILITY: Typed structured exception classes and error codes for data-overview (data-resilience-posture).
// FLOW: Service / Repository -> SuperadminDataResilience*Exception -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminDataResilienceForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'DATA_RESILIENCE.FORBIDDEN',
    message = 'Insufficient data resilience permissions.',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminDataResilienceValidationException extends BadRequestException {
  constructor(
    errorCode = 'DATA_RESILIENCE.VALIDATION_FAILED',
    message = 'Invalid data overview request.',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminDataResilienceConflictException extends ConflictException {
  constructor(
    errorCode = 'DATA_RESILIENCE.CONFLICT',
    message = 'Data overview record conflict.',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminDataResilienceNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'DATA_RESILIENCE.NOT_FOUND',
    message = 'Data overview resource was not found.',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminDataResilienceInternalException extends InternalServerErrorException {
  constructor(
    message = 'Data resilience persistence operation failed.',
    errorCode = 'DATA_RESILIENCE.INTERNAL_ERROR',
    messageKey = errorCode,
  ) {
    super({ errorCode, messageKey, message });
  }
}
