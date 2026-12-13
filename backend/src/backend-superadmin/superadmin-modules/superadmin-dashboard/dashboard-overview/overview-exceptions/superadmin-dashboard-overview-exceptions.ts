// RESPONSIBILITY: Typed exception classes and error codes for dashboard-overview.
// FLOW: Service / ReadRepository -> SuperadminDashboardOverview*Exception -> NestJS global exception filter

import { BadRequestException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';

export class SuperadminDashboardOverviewForbiddenException extends ForbiddenException {
  constructor(message = 'DASHBOARD.OVERVIEW.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminDashboardOverviewValidationException extends BadRequestException {
  constructor(message = 'DASHBOARD.OVERVIEW.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminDashboardOverviewInternalException extends InternalServerErrorException {
  constructor(message = 'DASHBOARD.OVERVIEW.INTERNAL_ERROR') {
    super(message);
  }
}
