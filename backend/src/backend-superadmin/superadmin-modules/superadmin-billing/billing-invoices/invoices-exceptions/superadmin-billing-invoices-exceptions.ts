// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-invoices-exceptions.ts.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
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
