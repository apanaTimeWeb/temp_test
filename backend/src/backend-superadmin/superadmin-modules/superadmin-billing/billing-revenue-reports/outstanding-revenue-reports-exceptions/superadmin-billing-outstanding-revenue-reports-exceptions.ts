// RESPONSIBILITY: Typed exception classes with errorCode and EN/HI messageKey for billing-outstanding-revenue-reports (Rule 6, Rule 64).
// FLOW: Services / Repositories -> SuperadminOutstandingRevenueReports*Exception -> HTTP error mapping

import { BadRequestException, ConflictException, ForbiddenException, InternalServerErrorException, NotFoundException } from '@nestjs/common';

import {
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS,
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MESSAGE_KEYS,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';

export class SuperadminOutstandingRevenueReportsForbiddenException extends ForbiddenException {
  readonly errorCode = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.FORBIDDEN;
  readonly messageKey = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MESSAGE_KEYS.FORBIDDEN;

  constructor(message: string = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.FORBIDDEN) {
    super(message);
  }
}

export class SuperadminOutstandingRevenueReportsValidationException extends BadRequestException {
  readonly errorCode = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.VALIDATION;
  readonly messageKey = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MESSAGE_KEYS.VALIDATION;

  constructor(message: string = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.VALIDATION) {
    super(message);
  }
}

export class SuperadminOutstandingRevenueReportsInternalException extends InternalServerErrorException {
  readonly errorCode = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.INTERNAL;
  readonly messageKey = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MESSAGE_KEYS.INTERNAL;

  constructor(message: string = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.INTERNAL) {
    super(message);
  }
}

export class SuperadminOutstandingRevenueReportsNotFoundException extends NotFoundException {
  readonly errorCode = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.NOT_FOUND;
  readonly messageKey = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MESSAGE_KEYS.NOT_FOUND;

  constructor(message: string = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.NOT_FOUND) {
    super(message);
  }
}

export class SuperadminOutstandingRevenueReportsConflictException extends ConflictException {
  readonly errorCode = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.CONFLICT;
  readonly messageKey = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MESSAGE_KEYS.CONFLICT;

  constructor(message: string = SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS.CONFLICT) {
    super(message);
  }
}
