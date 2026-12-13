// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-settings-library-configuration.
// FLOW: services/repositories -> superadmin-settings-library-configuration-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSettingsLibraryConfigurationForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN',
    message = 'Insufficient library configuration settings permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSettingsLibraryConfigurationValidationException extends BadRequestException {
  constructor(
    errorCode = 'SETTINGS.LIBRARY_CONFIG.VALIDATION_FAILED',
    message = 'Invalid library configuration defaults payload.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSettingsLibraryConfigurationNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SETTINGS.LIBRARY_CONFIG.NOT_FOUND',
    message = 'Library configuration defaults record was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSettingsLibraryConfigurationInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SETTINGS.LIBRARY_CONFIG.INTERNAL_ERROR',
    message = 'Library configuration persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
