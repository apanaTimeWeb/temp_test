// RESPONSIBILITY: Superadmin module artifact for superadmin-features-tenant-overrides-exceptions.ts.
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';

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
