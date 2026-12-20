// RESPONSIBILITY: Domain-typed HTTP exceptions with messageKey for superadmin-security-overview.
// FLOW: services/repositories -> superadmin-security-overview-exceptions.ts -> CoreApiExceptionFilter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminSecurityOverviewForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.OVERVIEW.FORBIDDEN',
    message = 'Insufficient security overview permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityOverviewValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.OVERVIEW.VALIDATION_FAILED',
    message = 'Invalid security overview query parameters.',
    messageKey = 'errors.validation_failed',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityOverviewConflictException extends ConflictException {
  constructor(
    errorCode = 'SECURITY.OVERVIEW.CONFLICT',
    message = 'Security overview record conflicts with an existing entry.',
    messageKey = 'errors.conflict',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityOverviewInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.OVERVIEW.INTERNAL_ERROR',
    message = 'Security overview persistence query failed.',
    messageKey = 'errors.internal_error',
  ) {
    super({ errorCode, message, messageKey });
  }
}
