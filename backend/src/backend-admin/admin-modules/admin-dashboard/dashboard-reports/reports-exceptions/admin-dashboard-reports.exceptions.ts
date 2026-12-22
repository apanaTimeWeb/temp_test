// RESPONSIBILITY: Typed exceptions with errorCode, messageKey, and validationErrors for dashboard reports.
// FLOW: service -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_DASHBOARD_REPORTS_ERRORS } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';

import type { AdminDashboardReportsValidationError } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-types/admin-dashboard-reports.types.js';

export class AdminDashboardReportsValidationException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: AdminDashboardReportsValidationError[]) {
    super(
      {
        error: ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_DASHBOARD_REPORTS_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminDashboardReportsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_DASHBOARD_REPORTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminDashboardReportsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_DASHBOARD_REPORTS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
