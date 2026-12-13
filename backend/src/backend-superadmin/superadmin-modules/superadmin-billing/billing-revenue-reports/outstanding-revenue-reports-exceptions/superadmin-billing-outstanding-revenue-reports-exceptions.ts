// RESPONSIBILITY: Typed exception classes and error codes for billing-outstanding-revenue-reports.
// FLOW: QueryService / ReadRepository -> SuperadminOutstandingRevenueReports*Exception -> HTTP error mapping

import { BadRequestException, ForbiddenException, InternalServerErrorException, NotFoundException } from '@nestjs/common';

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

export class SuperadminOutstandingRevenueReportsInternalException extends InternalServerErrorException {
  constructor(message = 'BILLING.OUTSTANDING_REPORTS.INTERNAL_ERROR') {
    super(message);
  }
}

export class SuperadminOutstandingRevenueReportsNotFoundException extends NotFoundException {
  constructor(message = 'BILLING.OUTSTANDING_REPORTS.NOT_FOUND') {
    super(message);
  }
}
