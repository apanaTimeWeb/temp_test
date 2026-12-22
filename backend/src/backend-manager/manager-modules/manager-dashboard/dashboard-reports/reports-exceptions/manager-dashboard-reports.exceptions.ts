// RESPONSIBILITY: Typed exceptions for manager dashboard reports.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_DASHBOARD_REPORTS_ERRORS } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-constants/manager-dashboard-reports.constants.js';

export class ManagerDashboardReportsValidationException extends HttpException {
  readonly errorCode = MANAGER_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerDashboardReportsForbiddenException extends HttpException {
  readonly errorCode = MANAGER_DASHBOARD_REPORTS_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_DASHBOARD_REPORTS_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_DASHBOARD_REPORTS_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_DASHBOARD_REPORTS_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerDashboardReportsDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerDashboardReportsTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
