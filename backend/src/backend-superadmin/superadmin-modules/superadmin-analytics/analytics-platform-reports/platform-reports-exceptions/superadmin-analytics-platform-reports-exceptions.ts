// RESPONSIBILITY: Typed HTTP exception classes with structured error codes for analytics-platform-reports (Rule 6, Rule 64).
// FLOW: analytics-platform-reports services/repositories -> SuperadminAnalyticsPlatformReports*Exception -> Global Exception Filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';

import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';

/**
 * Thrown when an actor lacks required superadmin platform analytics permissions.
 * Intent: Enforce explicit RBAC denial at the service authorization boundary.
 * Edge Cases: Missing or empty permission sets.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 403 Forbidden.
 */
export class SuperadminAnalyticsPlatformReportsForbiddenException extends ForbiddenException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.FORBIDDEN,
    message = 'Insufficient permissions for platform analytics reports.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when filter or export parameters fail validation (e.g., inverted date range or invalid UUID).
 * Intent: Fail fast on malformed query or export payloads.
 * Edge Cases: startDate > endDate or non-UUID libraryId.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 400 Bad Request.
 */
export class SuperadminAnalyticsPlatformReportsValidationException extends BadRequestException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.VALIDATION_FAILED,
    message = 'Invalid platform analytics report parameters.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when PostgreSQL aggregation fails for platform analytics.
 * Intent: Surface database query errors explicitly without concealing failures behind zeroed counts.
 * Edge Cases: Database connection failure or uninitialized DataSource.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 500 Internal Server Error.
 */
export class SuperadminAnalyticsPlatformReportsInternalException extends InternalServerErrorException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
    message = 'Failed to compute platform analytics report from PostgreSQL.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}
