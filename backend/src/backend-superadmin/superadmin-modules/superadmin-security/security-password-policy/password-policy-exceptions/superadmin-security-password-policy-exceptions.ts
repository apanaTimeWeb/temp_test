// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-password-policy.
// FLOW: services/repositories -> superadmin-security-password-policy-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityPasswordPolicyForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.PASSWORD_POLICY.FORBIDDEN',
    message = 'Insufficient password policy permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityPasswordPolicyValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.PASSWORD_POLICY.VALIDATION_FAILED',
    message = 'Invalid password policy payload.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityPasswordPolicyNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SECURITY.PASSWORD_POLICY.NOT_FOUND',
    message = 'Password policy record was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityPasswordPolicyInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.PASSWORD_POLICY.INTERNAL_ERROR',
    message = 'Password policy persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
