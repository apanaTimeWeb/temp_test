// RESPONSIBILITY: Domain-typed HTTP exceptions with messageKey for superadmin-security-threats.
// FLOW: services/repositories -> superadmin-security-threats-exceptions.ts -> CoreApiExceptionFilter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityThreatsForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.THREATS.FORBIDDEN',
    message = 'Insufficient security threats permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityThreatsValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.THREATS.VALIDATION_FAILED',
    message = 'Invalid security threat payload.',
    messageKey = 'errors.validation_failed',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityThreatsNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SECURITY.THREATS.NOT_FOUND',
    message = 'Security threat record was not found.',
    messageKey = 'errors.not_found',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityThreatsConflictException extends ConflictException {
  constructor(
    errorCode = 'SECURITY.THREATS.CONFLICT',
    message = 'Security threat record already exists or conflicts with an existing entry.',
    messageKey = 'errors.conflict',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityThreatsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.THREATS.INTERNAL_ERROR',
    message = 'Security threats persistence query failed.',
    messageKey = 'errors.internal_error',
  ) {
    super({ errorCode, message, messageKey });
  }
}
