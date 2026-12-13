// RESPONSIBILITY: Domain-typed HTTP exceptions for superadmin-settings-branding.
// FLOW: services/repositories -> superadmin-settings-branding-exceptions.ts -> NestJS global exception filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminSettingsBrandingForbiddenException extends ForbiddenException {
  constructor(
    errorCode = 'SETTINGS.BRANDING.FORBIDDEN',
    message = 'Insufficient branding settings permissions.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSettingsBrandingValidationException extends BadRequestException {
  constructor(
    errorCode = 'SETTINGS.BRANDING.VALIDATION_FAILED',
    message = 'Invalid branding settings payload.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSettingsBrandingNotFoundException extends NotFoundException {
  constructor(
    errorCode = 'SETTINGS.BRANDING.NOT_FOUND',
    message = 'Branding settings record was not found.',
  ) {
    super({ errorCode, message });
  }
}

export class SuperadminSettingsBrandingInternalException extends InternalServerErrorException {
  constructor(
    errorCode = 'SETTINGS.BRANDING.INTERNAL_ERROR',
    message = 'Branding settings persistence query failed.',
  ) {
    super({ errorCode, message });
  }
}
