// RESPONSIBILITY: Typed HTTP exceptions with structured errorCode and EN/HI messageKey for analytics-usage-reports (Rule 6, Rule 64).
// FLOW: Service / Repositories -> SuperadminAnalyticsUsageReports*Exception -> NestJS global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_MESSAGE_KEYS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';

/**
 * Thrown when the caller lacks required superadmin analytics permissions.
 */
export class SuperadminAnalyticsUsageReportsForbiddenException extends HttpException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    message: string = SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES.FORBIDDEN,
    messageKey: string = SUPERADMIN_ANALYTICS_USAGE_REPORTS_MESSAGE_KEYS.FORBIDDEN,
  ) {
    super(
      {
        errorCode: SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.FORBIDDEN,
        messageKey,
        message,
      },
      HttpStatus.FORBIDDEN,
    );
    this.errorCode = SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.FORBIDDEN;
    this.messageKey = messageKey;
  }
}

/**
 * Thrown when usage report query/export parameters fail domain validation.
 */
export class SuperadminAnalyticsUsageReportsValidationException extends HttpException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    message: string = SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES.VALIDATION,
    messageKey: string = SUPERADMIN_ANALYTICS_USAGE_REPORTS_MESSAGE_KEYS.VALIDATION,
  ) {
    super(
      {
        errorCode: SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.VALIDATION,
        messageKey,
        message,
      },
      HttpStatus.BAD_REQUEST,
    );
    this.errorCode = SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.VALIDATION;
    this.messageKey = messageKey;
  }
}

/**
 * Thrown when authoritative database queries fail, DataSource is unavailable, or audit TX fails.
 */
export class SuperadminAnalyticsUsageReportsInternalException extends HttpException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    message: string = SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES.QUERY_FAILED,
    messageKey: string = SUPERADMIN_ANALYTICS_USAGE_REPORTS_MESSAGE_KEYS.INTERNAL,
  ) {
    super(
      {
        errorCode: SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.INTERNAL,
        messageKey,
        message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
    this.errorCode = SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.INTERNAL;
    this.messageKey = messageKey;
  }
}
