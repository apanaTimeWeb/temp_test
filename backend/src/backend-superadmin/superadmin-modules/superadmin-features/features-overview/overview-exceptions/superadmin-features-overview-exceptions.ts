// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-exceptions.ts.
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';

export class SuperadminFeaturesOverviewForbiddenException extends ForbiddenException {
  constructor(message = 'FEATURES.OVERVIEW.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminFeaturesOverviewNotFoundException extends NotFoundException {
  constructor(moduleId: string) {
    super(`FEATURES.OVERVIEW.NOT_FOUND:${moduleId}`);
  }
}

export class SuperadminFeaturesOverviewValidationException extends BadRequestException {
  constructor(message = 'FEATURES.OVERVIEW.VALIDATION_FAILED') {
    super(message);
  }
}
