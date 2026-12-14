// RESPONSIBILITY: Typed HTTP exceptions for analytics-usage-reports so failures never silently degrade to zero metrics.
// FLOW: Service / ReadRepository -> SuperadminAnalyticsUsageReports*Exception -> NestJS global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';

/**
 * Thrown when the caller lacks required superadmin analytics permissions.
 */
export class SuperadminAnalyticsUsageReportsForbiddenException extends HttpException {
  constructor(message = 'Missing required permission for usage analytics reports') {
    super(
      {
        errorCode: SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.FORBIDDEN,
        message,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

/**
 * Thrown when usage report query/export parameters fail domain validation.
 */
export class SuperadminAnalyticsUsageReportsValidationException extends HttpException {
  constructor(message = 'Invalid usage report filter parameters') {
    super(
      {
        errorCode: SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.VALIDATION,
        message,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/**
 * Thrown when authoritative database queries fail or DataSource is unavailable.
 */
export class SuperadminAnalyticsUsageReportsInternalException extends HttpException {
  constructor(message = 'Failed to query usage analytics metrics from PostgreSQL') {
    super(
      {
        errorCode: SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.INTERNAL,
        message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
