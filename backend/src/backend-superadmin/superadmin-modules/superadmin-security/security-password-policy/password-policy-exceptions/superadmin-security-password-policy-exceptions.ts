// RESPONSIBILITY: Domain-typed HTTP exceptions with messageKey for superadmin-security-password-policy.
// FLOW: services/repositories -> superadmin-security-password-policy-exceptions.ts -> CoreApiExceptionFilter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityPasswordPolicyForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.PASSWORD_POLICY.FORBIDDEN',
    message = 'Insufficient password policy permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityPasswordPolicyValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.PASSWORD_POLICY.VALIDATION_FAILED',
    message = 'Invalid password policy payload.',
    messageKey = 'errors.validation_failed',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityPasswordPolicyNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SECURITY.PASSWORD_POLICY.NOT_FOUND',
    message = 'Password policy record was not found.',
    messageKey = 'errors.not_found',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityPasswordPolicyConflictException extends ConflictException {
  constructor(
    errorCode = 'SECURITY.PASSWORD_POLICY.CONFLICT',
    message = 'Password policy record conflicts with an existing entry.',
    messageKey = 'errors.conflict',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityPasswordPolicyInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.PASSWORD_POLICY.INTERNAL_ERROR',
    message = 'Password policy persistence query failed.',
    messageKey = 'errors.internal_error',
  ) {
    super({ errorCode, message, messageKey });
  }
}
