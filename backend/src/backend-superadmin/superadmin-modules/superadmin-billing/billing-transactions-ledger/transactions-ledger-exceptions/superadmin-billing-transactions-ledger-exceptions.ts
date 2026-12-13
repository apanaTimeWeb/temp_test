// RESPONSIBILITY: Typed exception classes and error codes for billing-transactions-ledger.
// FLOW: QueryService / ReadRepository -> SuperadminTransactionsLedger*Exception -> HTTP error mapping

import { BadRequestException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';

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

export class SuperadminTransactionsLedgerInternalException extends InternalServerErrorException {
  constructor(message = 'BILLING.TRANSACTIONS_LEDGER.INTERNAL_ERROR') {
    super(message);
  }
}
