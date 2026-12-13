// RESPONSIBILITY: Typed exception classes and error codes for billing-invoices.
// FLOW: Services / Repositories -> SuperadminBillingInvoices*Exception -> HTTP error mapping

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export class SuperadminBillingInvoicesForbiddenException extends ForbiddenException {
  constructor(message = 'BILLING.INVOICES.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminBillingInvoicesNotFoundException extends NotFoundException {
  constructor(invoiceId: string) {
    super(`BILLING.INVOICES.NOT_FOUND:${invoiceId}`);
  }
}

export class SuperadminBillingInvoicesValidationException extends BadRequestException {
  constructor(message = 'BILLING.INVOICES.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminBillingInvoicesConflictException extends ConflictException {
  constructor(message = 'BILLING.INVOICES.CONFLICT') {
    super(message);
  }
}

export class SuperadminBillingInvoicesInternalException extends InternalServerErrorException {
  constructor(message = 'BILLING.INVOICES.INTERNAL_ERROR') {
    super(message);
  }
}
