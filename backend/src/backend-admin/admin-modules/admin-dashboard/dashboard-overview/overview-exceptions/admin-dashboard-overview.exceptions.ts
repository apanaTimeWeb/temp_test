// RESPONSIBILITY: Typed exceptions with errorCode, messageKey, and validationErrors for dashboard overview.
// FLOW: service -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_DASHBOARD_OVERVIEW_ERRORS } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants.js';

import type { AdminDashboardOverviewValidationError } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types.js';

export class AdminDashboardOverviewValidationException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: AdminDashboardOverviewValidationError[]) {
    super(
      {
        error: ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_DASHBOARD_OVERVIEW_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminDashboardOverviewDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_DASHBOARD_OVERVIEW_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminDashboardOverviewTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_DASHBOARD_OVERVIEW_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
