// RESPONSIBILITY: Domain-typed HTTP exceptions with messageKey for superadmin-security-mfa.
// FLOW: services/repositories -> superadmin-security-mfa-exceptions.ts -> CoreApiExceptionFilter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityMfaForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.MFA.FORBIDDEN',
    message = 'Insufficient MFA policy permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityMfaValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.MFA.VALIDATION_FAILED',
    message = 'Invalid MFA policy payload.',
    messageKey = 'errors.validation_failed',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityMfaNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SECURITY.MFA.NOT_FOUND',
    message = 'MFA policy record was not found.',
    messageKey = 'errors.not_found',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityMfaConflictException extends ConflictException {
  constructor(
    errorCode = 'SECURITY.MFA.CONFLICT',
    message = 'MFA policy record conflicts with an existing entry.',
    messageKey = 'errors.conflict',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSecurityMfaInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.MFA.INTERNAL_ERROR',
    message = 'MFA policy persistence query failed.',
    messageKey = 'errors.internal_error',
  ) {
    super({ errorCode, message, messageKey });
  }
}
