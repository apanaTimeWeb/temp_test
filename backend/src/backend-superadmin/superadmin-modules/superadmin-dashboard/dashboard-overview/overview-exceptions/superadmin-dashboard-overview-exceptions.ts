// RESPONSIBILITY: Typed exception classes with errorCode/messageKey for dashboard-overview.
// FLOW: Service / ReadRepository -> SuperadminDashboardOverview*Exception -> NestJS global exception filter

import { BadRequestException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';

export class SuperadminDashboardOverviewForbiddenException extends ForbiddenException {
  readonly errorCode = 'DASHBOARD.OVERVIEW.FORBIDDEN' as const;
  readonly messageKey = 'errors.forbidden' as const;

  constructor(message: string = 'DASHBOARD.OVERVIEW.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminDashboardOverviewValidationException extends BadRequestException {
  readonly errorCode = 'DASHBOARD.OVERVIEW.VALIDATION_FAILED' as const;
  readonly messageKey = 'errors.validation_failed' as const;

  constructor(message: string = 'DASHBOARD.OVERVIEW.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminDashboardOverviewInternalException extends InternalServerErrorException {
  readonly errorCode = 'DASHBOARD.OVERVIEW.INTERNAL_ERROR' as const;
  readonly messageKey = 'errors.internal_error' as const;

  constructor(message: string = 'DASHBOARD.OVERVIEW.INTERNAL_ERROR') {
    super(message);
  }
}
