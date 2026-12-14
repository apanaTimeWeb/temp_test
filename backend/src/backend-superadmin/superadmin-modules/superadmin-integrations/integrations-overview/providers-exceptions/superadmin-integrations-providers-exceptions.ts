// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-integrations-providers.
// FLOW: services/repositories -> superadmin-integrations-providers-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminIntegrationsProvidersForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'INTEGRATIONS.PROVIDERS.FORBIDDEN',
    message = 'Insufficient integration provider permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationsProvidersValidationException extends BadRequestException {
  constructor(
    errorCode = 'INTEGRATIONS.PROVIDERS.VALIDATION_FAILED',
    message = 'Invalid integration provider request.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationsProvidersNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'INTEGRATIONS.PROVIDERS.NOT_FOUND',
    message = 'Integration provider configuration was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationsProvidersConflictException extends ConflictException {
  constructor(
    errorCode = 'INTEGRATIONS.PROVIDERS.CONFLICT',
    message = 'Integration provider identifier conflict.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminIntegrationsProvidersInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'INTEGRATIONS.PROVIDERS.INTERNAL_ERROR',
    message = 'Integration provider persistence operation failed.',
  ) {
    super({ errorCode, message });
  }
}
