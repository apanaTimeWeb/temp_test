// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-outstanding-revenue-reports-exceptions.ts.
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
