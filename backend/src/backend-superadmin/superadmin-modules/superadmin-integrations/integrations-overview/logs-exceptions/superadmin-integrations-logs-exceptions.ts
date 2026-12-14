// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-integrations-logs.
// FLOW: services/repositories -> superadmin-integrations-logs-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminIntegrationsLogsForbiddenException extends ForbiddenException {
  constructor(errorCode = 'INTEGRATIONS.LOGS.FORBIDDEN', message = 'Insufficient integration logs permissions.') {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationsLogsValidationException extends BadRequestException {
  constructor(errorCode = 'INTEGRATIONS.LOGS.VALIDATION_FAILED', message = 'Invalid integration logs request.') {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationsLogsNotFoundException extends NotFoundException {
  constructor(errorCode = 'INTEGRATIONS.LOGS.NOT_FOUND', message = 'Integration diagnostic log was not found.') {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationsLogsInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'INTEGRATIONS.LOGS.INTERNAL_ERROR',
    message = 'Integration logs persistence operation failed.',
  ) {
    super({ errorCode, message });
  }
}
