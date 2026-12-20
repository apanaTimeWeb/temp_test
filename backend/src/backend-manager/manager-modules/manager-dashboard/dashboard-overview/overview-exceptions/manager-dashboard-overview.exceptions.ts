// RESPONSIBILITY: Typed exceptions for manager dashboard overview.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_DASHBOARD_OVERVIEW_ERRORS } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants.js';

export class ManagerDashboardOverviewValidationException extends HttpException {
  readonly errorCode = MANAGER_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerDashboardOverviewForbiddenException extends HttpException {
  readonly errorCode = MANAGER_DASHBOARD_OVERVIEW_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_DASHBOARD_OVERVIEW_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_DASHBOARD_OVERVIEW_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_DASHBOARD_OVERVIEW_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerDashboardOverviewDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerDashboardOverviewTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
