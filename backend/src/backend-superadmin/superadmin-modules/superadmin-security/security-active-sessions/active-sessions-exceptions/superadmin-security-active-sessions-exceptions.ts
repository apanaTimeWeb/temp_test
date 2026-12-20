// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-active-sessions.
// FLOW: services/repositories -> superadmin-security-active-sessions-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityActiveSessionsForbiddenException extends ForbiddenException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.ACTIVE_SESSIONS.FORBIDDEN',
    message = 'Insufficient active session management permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.FORBIDDEN, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityActiveSessionsValidationException extends BadRequestException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.ACTIVE_SESSIONS.INVALID_QUERY',
    message = 'Invalid active session request parameter.',
    messageKey = 'errors.validationFailed',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.BAD_REQUEST, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityActiveSessionsNotFoundException extends NotFoundException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.ACTIVE_SESSIONS.NOT_FOUND',
    message = 'Active session was not found.',
    messageKey = 'errors.notFound',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.NOT_FOUND, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityActiveSessionsInternalException extends InternalServerErrorException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.ACTIVE_SESSIONS.QUERY_FAILED',
    message = 'Active sessions persistence query failed.',
    messageKey = 'errors.internalError',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}
