// RESPONSIBILITY: Typed exception classes and error codes for billing-outstanding-revenue-reports.
// FLOW: SuperadminBillingOutstandingRevenueReportsQueryService -> SuperadminOutstandingRevenueReportsForbiddenException -> HTTP error mapping

import { BadRequestException, ForbiddenException } from '@nestjs/common';

export class SuperadminOutstandingRevenueReportsForbiddenException extends ForbiddenException {
  constructor(message = 'BILLING.OUTSTANDING_REPORTS.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminOutstandingRevenueReportsValidationException extends BadRequestException {
  constructor(message = 'BILLING.OUTSTANDING_REPORTS.VALIDATION_FAILED') {
    super(message);
  }
}
