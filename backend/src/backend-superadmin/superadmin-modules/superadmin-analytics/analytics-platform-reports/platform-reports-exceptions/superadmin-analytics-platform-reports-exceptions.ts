// RESPONSIBILITY: Typed HTTP exception classes with structured error codes for analytics-platform-reports (Rule 6, Rule 64, Rule 107).
// FLOW: analytics-platform-reports services/repositories -> SuperadminAnalyticsPlatformReports*Exception -> Global Exception Filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';

/**
 * Thrown when an actor lacks required superadmin platform analytics permissions.
 */
export class SuperadminAnalyticsPlatformReportsForbiddenException extends ForbiddenException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.FORBIDDEN,
    message: string = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.FORBIDDEN,
    messageKey = 'errors.platform_reports.forbidden',
  ) {
    super({ message, errorCode, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when filter or export parameters fail validation (e.g., invalid/inverted dates or UUID).
 */
export class SuperadminAnalyticsPlatformReportsValidationException extends BadRequestException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.VALIDATION_FAILED,
    message: string = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.INVALID_PARAMS,
    messageKey = 'errors.platform_reports.validationFailed',
  ) {
    super({ message, errorCode, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when PostgreSQL aggregation or audit persistence fails for platform analytics.
 * AI Notes: Never embed raw err.message or SQL here.
 */
export class SuperadminAnalyticsPlatformReportsInternalException extends InternalServerErrorException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
    message: string = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
    messageKey = 'errors.platform_reports.queryFailed',
  ) {
    super({ message, errorCode, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
    this.message = `${errorCode}: ${message}`;
  }
}
