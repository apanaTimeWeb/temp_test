// RESPONSIBILITY: Domain-typed HTTP exceptions with messageKey for superadmin-settings-branding.
// FLOW: services/repositories -> superadmin-settings-branding-exceptions.ts -> CoreApiExceptionFilter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSettingsBrandingForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SETTINGS.BRANDING.FORBIDDEN',
    message = 'Insufficient branding settings permissions.',
    messageKey = 'errors.forbidden',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsBrandingValidationException extends BadRequestException {
  constructor(
    errorCode = 'SETTINGS.BRANDING.VALIDATION_FAILED',
    message = 'Invalid branding settings payload.',
    messageKey = 'errors.validation_failed',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsBrandingNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SETTINGS.BRANDING.NOT_FOUND',
    message = 'Branding settings record was not found.',
    messageKey = 'errors.not_found',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsBrandingConflictException extends ConflictException {
  constructor(
    errorCode = 'SETTINGS.BRANDING.CONFLICT',
    message = 'Branding settings record conflicts with an existing entry.',
    messageKey = 'errors.conflict',
  ) {
    super({ errorCode, message, messageKey });
  }
}

export class SuperadminSettingsBrandingInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SETTINGS.BRANDING.INTERNAL_ERROR',
    message = 'Branding settings persistence query failed.',
    messageKey = 'errors.internal_error',
  ) {
    super({ errorCode, message, messageKey });
  }
}
