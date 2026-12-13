// RESPONSIBILITY: Typed HTTP exception classes with structured error codes for analytics-billing-reports (Rule 6, Rule 64).
// FLOW: analytics-billing-reports services/repositories -> SuperadminAnalyticsBillingReports*Exception -> Global Exception Filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';

/**
 * Thrown when an actor lacks required superadmin billing analytics permissions.
 * Intent: Enforce explicit RBAC denial at the service authorization boundary.
 * Edge Cases: Missing or empty permission sets.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 403 Forbidden.
 */
export class SuperadminAnalyticsBillingReportsForbiddenException extends ForbiddenException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.FORBIDDEN,
    message = 'Insufficient permissions for billing analytics reports.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when filter or export parameters fail validation (e.g., invalid date range or UUID).
 * Intent: Fail fast on malformed query or export payloads.
 * Edge Cases: startDate > endDate or non-UUID libraryId.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 400 Bad Request.
 */
export class SuperadminAnalyticsBillingReportsValidationException extends BadRequestException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.VALIDATION_FAILED,
    message = 'Invalid billing analytics report parameters.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when PostgreSQL aggregation fails for billing analytics.
 * Intent: Surface database query errors explicitly without concealing failures behind zeroed metrics.
 * Edge Cases: Missing table/column or database connection failure.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 500 Internal Server Error.
 */
export class SuperadminAnalyticsBillingReportsInternalException extends InternalServerErrorException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
    message = 'Failed to compute billing analytics report from PostgreSQL.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}
