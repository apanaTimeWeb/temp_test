// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-login-security.
// FLOW: services/repositories -> superadmin-security-login-security-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityLoginSecurityForbiddenException extends ForbiddenException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.LOGIN.FORBIDDEN',
    message = 'Insufficient login security policy permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.FORBIDDEN, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityLoginSecurityValidationException extends BadRequestException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.LOGIN.VALIDATION_FAILED',
    message = 'Invalid login security policy payload.',
    messageKey = 'errors.validationFailed',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.BAD_REQUEST, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityLoginSecurityNotFoundException extends NotFoundException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.LOGIN.NOT_FOUND',
    message = 'Login security policy record was not found.',
    messageKey = 'errors.notFound',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.NOT_FOUND, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

export class SuperadminSecurityLoginSecurityInternalException extends InternalServerErrorException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode = 'SECURITY.LOGIN.QUERY_FAILED',
    message = 'Login security policy persistence query failed.',
    messageKey = 'errors.queryFailed',
  ) {
    super({ errorCode, message, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}
