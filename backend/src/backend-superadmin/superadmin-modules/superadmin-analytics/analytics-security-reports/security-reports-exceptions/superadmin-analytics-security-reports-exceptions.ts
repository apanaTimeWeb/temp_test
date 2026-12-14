// RESPONSIBILITY: Typed HTTP exception classes with structured error codes for analytics-security-reports (Rule 6, Rule 64).
// FLOW: analytics-security-reports services/repositories -> SuperadminAnalyticsSecurityReports*Exception -> Global Exception Filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';

/**
 * Thrown when an actor lacks required superadmin security analytics permissions.
 * Intent: Enforce explicit RBAC denial at the service authorization boundary.
 * Edge Cases: Missing or empty permission sets.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 403 Forbidden.
 */
export class SuperadminAnalyticsSecurityReportsForbiddenException extends ForbiddenException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.FORBIDDEN,
    message = 'Insufficient permissions for security analytics reports.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when filter or export parameters fail validation (e.g., inverted date range).
 * Intent: Fail fast on malformed query or export payloads.
 * Edge Cases: startDate > endDate.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 400 Bad Request.
 */
export class SuperadminAnalyticsSecurityReportsValidationException extends BadRequestException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.VALIDATION_FAILED,
    message = 'Invalid security analytics report parameters.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when PostgreSQL aggregation fails for security analytics.
 * Intent: Surface database query errors explicitly without concealing failures behind zeroed counts.
 * Edge Cases: Database connection failure or uninitialized DataSource.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 500 Internal Server Error.
 */
export class SuperadminAnalyticsSecurityReportsInternalException extends InternalServerErrorException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
    message = 'Failed to compute security analytics report from PostgreSQL.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}
