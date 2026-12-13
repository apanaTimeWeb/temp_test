// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-login-security.
// FLOW: services/repositories -> superadmin-security-login-security-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityLoginSecurityForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.LOGIN.FORBIDDEN',
    message = 'Insufficient login security policy permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityLoginSecurityValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.LOGIN.VALIDATION_FAILED',
    message = 'Invalid login security policy payload.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityLoginSecurityNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SECURITY.LOGIN.NOT_FOUND',
    message = 'Login security policy record was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityLoginSecurityInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.LOGIN.INTERNAL_ERROR',
    message = 'Login security policy persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
