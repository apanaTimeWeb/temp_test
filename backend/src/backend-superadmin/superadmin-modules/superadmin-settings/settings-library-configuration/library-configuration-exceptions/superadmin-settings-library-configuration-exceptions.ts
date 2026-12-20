// RESPONSIBILITY: Domain-typed HTTP exceptions with messageKey for superadmin-settings-library-configuration.
// FLOW: services/repositories -> superadmin-settings-library-configuration-exceptions.ts -> CoreApiExceptionFilter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSettingsLibraryConfigurationForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SETTINGS.LIBRARY_CONFIG.FORBIDDEN',
    message = 'Insufficient library configuration settings permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsLibraryConfigurationValidationException extends BadRequestException {
  constructor(
    errorCode = 'SETTINGS.LIBRARY_CONFIG.VALIDATION_FAILED',
    message = 'Invalid library configuration defaults payload.',
    messageKey = 'errors.validation_failed',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsLibraryConfigurationNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SETTINGS.LIBRARY_CONFIG.NOT_FOUND',
    message = 'Library configuration defaults record was not found.',
    messageKey = 'errors.not_found',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsLibraryConfigurationConflictException extends ConflictException {
  constructor(
    errorCode = 'SETTINGS.LIBRARY_CONFIG.CONFLICT',
    message = 'Library configuration record conflicts with an existing entry.',
    messageKey = 'errors.conflict',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsLibraryConfigurationInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SETTINGS.LIBRARY_CONFIG.INTERNAL_ERROR',
    message = 'Library configuration persistence query failed.',
    messageKey = 'errors.internal_error',
  ) {
    super({ errorCode, message, messageKey });
  }
}
