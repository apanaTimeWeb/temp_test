// RESPONSIBILITY: Typed exception classes and error codes for billing-transactions-ledger.
// FLOW: QueryService / ReadRepository -> SuperadminTransactionsLedger*Exception -> HTTP error mapping

import { BadRequestException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';

export class SuperadminTransactionsLedgerForbiddenException extends ForbiddenException {
  readonly errorCode = 'BILLING.TRANSACTIONS_LEDGER.FORBIDDEN' as const;
  readonly messageKey = 'errors.forbidden' as const;

  constructor(message: string = 'BILLING.TRANSACTIONS_LEDGER.FORBIDDEN') {
    super(message);
  }
}

export class SuperadminTransactionsLedgerValidationException extends BadRequestException {
  readonly errorCode = 'BILLING.TRANSACTIONS_LEDGER.VALIDATION_FAILED' as const;
  readonly messageKey = 'errors.validation_failed' as const;

  constructor(message: string = 'BILLING.TRANSACTIONS_LEDGER.VALIDATION_FAILED') {
    super(message);
  }
}

export class SuperadminTransactionsLedgerInternalException extends InternalServerErrorException {
  readonly errorCode = 'BILLING.TRANSACTIONS_LEDGER.INTERNAL_ERROR' as const;
  readonly messageKey = 'errors.internal_error' as const;

  constructor(message: string = 'BILLING.TRANSACTIONS_LEDGER.INTERNAL_ERROR') {
    super(message);
  }
}
