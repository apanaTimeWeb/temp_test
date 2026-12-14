// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-settings-general.
// FLOW: services/repositories -> superadmin-settings-general-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSettingsGeneralForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SETTINGS.GENERAL.FORBIDDEN',
    message = 'Insufficient general settings permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSettingsGeneralValidationException extends BadRequestException {
  constructor(
    errorCode = 'SETTINGS.GENERAL.VALIDATION_FAILED',
    message = 'Invalid general settings payload.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSettingsGeneralNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SETTINGS.GENERAL.NOT_FOUND',
    message = 'General settings record was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSettingsGeneralInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SETTINGS.GENERAL.INTERNAL_ERROR',
    message = 'General settings persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
