// RESPONSIBILITY: Domain-typed HTTP exceptions with messageKey for superadmin-settings-general.
// FLOW: services/repositories -> superadmin-settings-general-exceptions.ts -> CoreApiExceptionFilter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSettingsGeneralForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SETTINGS.GENERAL.FORBIDDEN',
    message = 'Insufficient general settings permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsGeneralValidationException extends BadRequestException {
  constructor(
    errorCode = 'SETTINGS.GENERAL.VALIDATION_FAILED',
    message = 'Invalid general settings payload.',
    messageKey = 'errors.validation_failed',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsGeneralNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SETTINGS.GENERAL.NOT_FOUND',
    message = 'General settings record was not found.',
    messageKey = 'errors.not_found',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsGeneralConflictException extends ConflictException {
  constructor(
    errorCode = 'SETTINGS.GENERAL.CONFLICT',
    message = 'General settings record conflicts with an existing entry.',
    messageKey = 'errors.conflict',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsGeneralInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SETTINGS.GENERAL.INTERNAL_ERROR',
    message = 'General settings persistence query failed.',
    messageKey = 'errors.internal_error',
  ) {
    super({ errorCode, message, messageKey });
  }
}
