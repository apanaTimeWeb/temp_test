// RESPONSIBILITY: Typed structured exception classes and error codes for features-tenant-overrides.
// FLOW: Services / Repositories -> SuperadminTenantOverrides*Exception -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminTenantOverridesForbiddenException extends ForbiddenException {
  constructor(errorCode = 'FEATURES.TENANT_OVERRIDES.FORBIDDEN', message = 'Insufficient tenant overrides permissions.', messageKey = errorCode) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminTenantOverridesNotFoundException extends NotFoundException {
  constructor(overrideId: string, errorCode = 'FEATURES.TENANT_OVERRIDES.NOT_FOUND', messageKey = errorCode) {
    super({ errorCode, messageKey, message: `FEATURES.TENANT_OVERRIDES.NOT_FOUND:${overrideId}` });
  }
}

export class SuperadminTenantOverridesValidationException extends BadRequestException {
  constructor(message = 'FEATURES.TENANT_OVERRIDES.VALIDATION_FAILED', errorCode = 'FEATURES.TENANT_OVERRIDES.VALIDATION_FAILED', messageKey = errorCode) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminTenantOverridesConflictException extends ConflictException {
  constructor(errorCode = 'FEATURES.TENANT_OVERRIDES.CONFLICT', message = 'Tenant override record conflict.', messageKey = errorCode) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminTenantOverridesInternalException extends InternalServerErrorException {
  constructor(errorCode = 'FEATURES.TENANT_OVERRIDES.INTERNAL_ERROR', message = 'Tenant overrides persistence failed.', messageKey = errorCode) {
    super({ errorCode, messageKey, message });
  }
}
