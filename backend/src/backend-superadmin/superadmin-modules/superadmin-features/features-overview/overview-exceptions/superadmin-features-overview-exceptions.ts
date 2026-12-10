// RESPONSIBILITY: Typed exception classes and error codes for features-overview.
// FLOW: SuperadminFeaturesOverviewApiGuardSimulationService | SuperadminFeaturesOverviewAuthorizationService | SuperadminFeaturesOverviewPlanEntitlementUpdateService | SuperadminFeaturesOverviewPlatformModuleStateQueryService | +1 more -> SuperadminFeaturesOverviewForbiddenException -> HTTP error mapping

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
