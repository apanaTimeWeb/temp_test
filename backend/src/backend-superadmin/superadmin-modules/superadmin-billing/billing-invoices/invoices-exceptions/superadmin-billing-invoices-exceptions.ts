// RESPONSIBILITY: Typed exception classes with structured errorCode and EN/HI messageKey for billing-invoices (Rule 6, Rule 64).
// FLOW: Services / Repositories -> SuperadminBillingInvoices*Exception -> HTTP error mapping

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminBillingInvoicesForbiddenException extends ForbiddenException {
  readonly errorCode = 'BILLING.INVOICES.FORBIDDEN';
  readonly messageKey = 'billingInvoices.errors.forbidden';

  constructor(message = 'BILLING.INVOICES.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminBillingInvoicesNotFoundException extends NotFoundException {
  readonly errorCode = 'BILLING.INVOICES.NOT_FOUND';
  readonly messageKey = 'billingInvoices.errors.notFound';

  constructor(invoiceId: string) {
    super(`BILLING.INVOICES.NOT_FOUND:${invoiceId}`);
  }
}

export class SuperadminBillingInvoicesValidationException extends BadRequestException {
  readonly errorCode = 'BILLING.INVOICES.VALIDATION_FAILED';
  readonly messageKey = 'billingInvoices.errors.validationFailed';

  constructor(message = 'BILLING.INVOICES.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminBillingInvoicesConflictException extends ConflictException {
  readonly errorCode = 'BILLING.INVOICES.CONFLICT';
  readonly messageKey = 'billingInvoices.errors.conflict';

  constructor(message = 'BILLING.INVOICES.CONFLICT') {
    super(message);
  }
}

export class SuperadminBillingInvoicesInternalException extends InternalServerErrorException {
  readonly errorCode = 'BILLING.INVOICES.INTERNAL_ERROR';
  readonly messageKey = 'billingInvoices.errors.internalError';

  constructor(message = 'BILLING.INVOICES.INTERNAL_ERROR') {
    super(message);
  }
}
