// RESPONSIBILITY: Typed HTTP exception classes with structured error codes and EN/HI message keys for analytics-security-reports (Rule 6, Rule 64).
// FLOW: analytics-security-reports services/repositories -> SuperadminAnalyticsSecurityReports*Exception -> Global Exception Filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';

/**
 * Thrown when an actor lacks required superadmin security analytics permissions.
 * Intent: Enforce explicit RBAC denial at the service authorization boundary.
 * Edge Cases: Missing or empty permission sets.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 403 Forbidden.
 */
export class SuperadminAnalyticsSecurityReportsForbiddenException extends ForbiddenException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.FORBIDDEN,
    message: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.FORBIDDEN,
    messageKey: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.FORBIDDEN,
  ) {
    super({ message, errorCode, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when filter or export parameters fail validation (e.g., invalid or inverted date range).
 * Intent: Fail fast on malformed query or export payloads.
 * Edge Cases: NaN timestamps, startDate > endDate.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 400 Bad Request.
 */
export class SuperadminAnalyticsSecurityReportsValidationException extends BadRequestException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.VALIDATION_FAILED,
    message: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.VALIDATION_FAILED,
    messageKey: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.VALIDATION_FAILED,
  ) {
    super({ message, errorCode, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when PostgreSQL aggregation or export audit persistence fails.
 * Intent: Surface safe database errors explicitly without leaking raw driver text or returning fake zeros.
 * Edge Cases: Database connection failure, uninitialized DataSource, or audit TX failure.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 500 Internal Server Error.
 */
export class SuperadminAnalyticsSecurityReportsInternalException extends InternalServerErrorException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
    message: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.QUERY_FAILED,
    messageKey: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.QUERY_FAILED,
  ) {
    super({ message, errorCode, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
    this.message = `${errorCode}: ${message}`;
  }
}
