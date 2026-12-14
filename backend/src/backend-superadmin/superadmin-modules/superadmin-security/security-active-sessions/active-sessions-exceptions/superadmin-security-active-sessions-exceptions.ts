// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-active-sessions.
// FLOW: services/repositories -> superadmin-security-active-sessions-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityActiveSessionsForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.ACTIVE_SESSIONS.FORBIDDEN',
    message = 'Insufficient active session management permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityActiveSessionsValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.ACTIVE_SESSIONS.VALIDATION_FAILED',
    message = 'Invalid active session request parameter.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityActiveSessionsNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SECURITY.ACTIVE_SESSIONS.NOT_FOUND',
    message = 'Active session was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityActiveSessionsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.ACTIVE_SESSIONS.INTERNAL_ERROR',
    message = 'Active sessions persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
