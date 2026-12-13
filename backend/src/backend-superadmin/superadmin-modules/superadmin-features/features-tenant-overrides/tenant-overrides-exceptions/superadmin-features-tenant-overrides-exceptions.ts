// RESPONSIBILITY: Typed exception classes and error codes for features-tenant-overrides.
// FLOW: SuperadminFeaturesTenantOverridesQueryService -> SuperadminTenantOverridesForbiddenException -> HTTP error mapping

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminTenantOverridesForbiddenException extends ForbiddenException {
  constructor(message = 'FEATURES.TENANT_OVERRIDES.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminTenantOverridesNotFoundException extends NotFoundException {
  constructor(overrideId: string) {
    super(`FEATURES.TENANT_OVERRIDES.NOT_FOUND:${overrideId}`);
  }
}

export class SuperadminTenantOverridesValidationException extends BadRequestException {
  constructor(message = 'FEATURES.TENANT_OVERRIDES.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminTenantOverridesInternalException extends InternalServerErrorException {
  constructor(errorCode = 'FEATURES.TENANT_OVERRIDES.INTERNAL_ERROR', message = 'Tenant overrides persistence failed.') {
    super({ errorCode, message });
  }
}
