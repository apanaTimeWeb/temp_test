// RESPONSIBILITY: Typed exceptions for dashboard overview.
// FLOW: AdminDashboardOverviewService -> AdminDashboardOverviewValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_DASHBOARD_OVERVIEW_ERRORS } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants.js';

export class AdminDashboardOverviewValidationException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminDashboardOverviewDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminDashboardOverviewTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
