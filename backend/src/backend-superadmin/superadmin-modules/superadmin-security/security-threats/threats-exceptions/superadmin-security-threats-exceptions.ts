// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-threats.
// FLOW: services/repositories -> superadmin-security-threats-exceptions.ts -> NestJS CoreApiExceptionFilter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityThreatsForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.THREATS.FORBIDDEN',
    message = 'Insufficient security threats permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityThreatsValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.THREATS.VALIDATION_FAILED',
    message = 'Invalid security threat payload.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityThreatsNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SECURITY.THREATS.NOT_FOUND',
    message = 'Security threat record was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityThreatsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.THREATS.INTERNAL_ERROR',
    message = 'Security threats persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
