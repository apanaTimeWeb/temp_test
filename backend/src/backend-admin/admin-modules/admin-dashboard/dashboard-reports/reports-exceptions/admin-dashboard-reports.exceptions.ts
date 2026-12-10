// RESPONSIBILITY: Typed exceptions for dashboard reports.
// FLOW: AdminDashboardReportsService -> AdminDashboardReportsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_DASHBOARD_REPORTS_ERRORS } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';

export class AdminDashboardReportsValidationException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminDashboardReportsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminDashboardReportsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
