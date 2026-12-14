// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-mfa.
// FLOW: services/repositories -> superadmin-security-mfa-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSecurityMfaForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.MFA.FORBIDDEN',
    message = 'Insufficient MFA policy permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityMfaValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.MFA.VALIDATION_FAILED',
    message = 'Invalid MFA policy payload.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityMfaNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SECURITY.MFA.NOT_FOUND',
    message = 'MFA policy record was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityMfaInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.MFA.INTERNAL_ERROR',
    message = 'MFA policy persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
