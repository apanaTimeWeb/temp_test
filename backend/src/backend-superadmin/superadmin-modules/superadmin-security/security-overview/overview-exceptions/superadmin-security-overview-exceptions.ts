// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-security-overview.
// FLOW: services/repositories -> superadmin-security-overview-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

export class SuperadminSecurityOverviewForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SECURITY.OVERVIEW.FORBIDDEN',
    message = 'Insufficient security overview permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityOverviewValidationException extends BadRequestException {
  constructor(
    errorCode = 'SECURITY.OVERVIEW.VALIDATION_FAILED',
    message = 'Invalid security overview query parameters.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSecurityOverviewInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SECURITY.OVERVIEW.INTERNAL_ERROR',
    message = 'Security overview persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
