// RESPONSIBILITY: Typed structured exception classes and error codes for features-overview.
// FLOW: Services / Repositories -> SuperadminFeaturesOverview*Exception -> NestJS global exception filter

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminFeaturesOverviewForbiddenException extends ForbiddenException {
  constructor(errorCode = 'FEATURES.OVERVIEW.FORBIDDEN', message = 'Insufficient features overview permissions.', messageKey = errorCode) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminFeaturesOverviewNotFoundException extends NotFoundException {
  constructor(moduleId: string, errorCode = 'FEATURES.OVERVIEW.NOT_FOUND', messageKey = errorCode) {
    super({ errorCode, messageKey, message: `FEATURES.OVERVIEW.NOT_FOUND:${moduleId}` });
  }
}

export class SuperadminFeaturesOverviewValidationException extends BadRequestException {
  constructor(message = 'FEATURES.OVERVIEW.VALIDATION_FAILED', errorCode = 'FEATURES.OVERVIEW.VALIDATION_FAILED', messageKey = errorCode) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminFeaturesOverviewConflictException extends ConflictException {
  constructor(errorCode = 'FEATURES.OVERVIEW.CONFLICT', message = 'Features overview record conflict.', messageKey = errorCode) {
    super({ errorCode, messageKey, message });
  }
}

export class SuperadminFeaturesOverviewInternalException extends InternalServerErrorException {
  constructor(errorCode = 'FEATURES.OVERVIEW.INTERNAL_ERROR', message = 'Features overview persistence failed.', messageKey = errorCode) {
    super({ errorCode, messageKey, message });
  }
}
