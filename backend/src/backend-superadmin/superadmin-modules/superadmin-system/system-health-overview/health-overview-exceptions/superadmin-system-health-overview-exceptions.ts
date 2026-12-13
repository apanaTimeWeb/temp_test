// RESPONSIBILITY: Typed HTTP exceptions for superadmin-system-health-overview.
// FLOW: Service/Repository -> SystemHealthOverview*Exception -> NestJS global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

export type SystemHealthOverviewErrorCode =
  | 'SYSTEM_HEALTH_OVERVIEW_BAD_REQUEST'
  | 'SYSTEM_HEALTH_OVERVIEW_FORBIDDEN'
  | 'SYSTEM_HEALTH_OVERVIEW_INTERNAL_ERROR';

export class SystemHealthOverviewException extends HttpException {
  readonly code: SystemHealthOverviewErrorCode;

  constructor(code: SystemHealthOverviewErrorCode, message: string, status: HttpStatus) {
    super({ code, message }, status);
    this.code = code;
  }
}

export class SystemHealthOverviewBadRequestException extends SystemHealthOverviewException {
  constructor(message: string) {
    super('SYSTEM_HEALTH_OVERVIEW_BAD_REQUEST', message, HttpStatus.BAD_REQUEST);
  }
}

export class SystemHealthOverviewForbiddenException extends SystemHealthOverviewException {
  constructor(message = 'Forbidden: missing superadmin.system.health.view permission') {
    super('SYSTEM_HEALTH_OVERVIEW_FORBIDDEN', message, HttpStatus.FORBIDDEN);
  }
}

export class SystemHealthOverviewInternalException extends SystemHealthOverviewException {
  constructor(message: string) {
    super('SYSTEM_HEALTH_OVERVIEW_INTERNAL_ERROR', message, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
