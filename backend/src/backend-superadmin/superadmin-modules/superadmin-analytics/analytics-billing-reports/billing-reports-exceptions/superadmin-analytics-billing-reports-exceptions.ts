// RESPONSIBILITY: Typed HTTP exception classes with structured error codes for analytics-billing-reports (Rule 6, Rule 64, Rule 107).
// FLOW: analytics-billing-reports services/repositories -> SuperadminAnalyticsBillingReports*Exception -> Global Exception Filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

import {
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';

/**
 * Thrown when an actor lacks required superadmin billing analytics permissions.
 * Intent: Enforce explicit RBAC denial at the service authorization boundary.
 * Edge Cases: Missing or empty permission sets.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 403 Forbidden.
 */
export class SuperadminAnalyticsBillingReportsForbiddenException extends ForbiddenException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.FORBIDDEN,
    message: string = SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.FORBIDDEN,
    messageKey = 'errors.billing_reports.forbidden',
  ) {
    super({ message, errorCode, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when filter or export parameters fail validation (e.g., invalid date range or UUID).
 * Intent: Fail fast on malformed query or export payloads.
 * Edge Cases: startDate > endDate, invalid ISO timestamp, or non-UUID libraryId.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 400 Bad Request.
 */
export class SuperadminAnalyticsBillingReportsValidationException extends BadRequestException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.VALIDATION_FAILED,
    message: string = SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.INVALID_PARAMS,
    messageKey = 'errors.billing_reports.validationFailed',
  ) {
    super({ message, errorCode, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when PostgreSQL aggregation or audit persistence fails for billing analytics.
 * Intent: Surface database query errors explicitly with sanitized public messages only.
 * Edge Cases: Missing table/column, uninitialized DataSource, or connection failure.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 500 Internal Server Error; never embed raw err.message or SQL here.
 */
export class SuperadminAnalyticsBillingReportsInternalException extends InternalServerErrorException {
  readonly errorCode: string;
  readonly messageKey: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
    message: string = SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
    messageKey = 'errors.billing_reports.queryFailed',
  ) {
    super({ message, errorCode, messageKey });
    this.errorCode = errorCode;
    this.messageKey = messageKey;
    this.message = `${errorCode}: ${message}`;
  }
}
