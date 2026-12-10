// RESPONSIBILITY: Superadmin module artifact for superadmin-billing-transactions-ledger-exceptions.ts.
import { BadRequestException, ForbiddenException } from '@nestjs/common';

export class SuperadminTransactionsLedgerForbiddenException extends ForbiddenException {
  constructor(message = 'BILLING.TRANSACTIONS_LEDGER.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminTransactionsLedgerValidationException extends BadRequestException {
  constructor(message = 'BILLING.TRANSACTIONS_LEDGER.VALIDATION_FAILED') {
    super(message);
  }
}
