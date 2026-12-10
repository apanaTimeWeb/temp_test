// RESPONSIBILITY: Typed exceptions for daily settlements.
// FLOW: AdminAccountingDailySettlementService -> AdminAccountingSettlementValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ACCOUNTING_SETTLEMENT_ERRORS } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';

export class AdminAccountingSettlementValidationException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super({ error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.messageKey }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminAccountingSettlementNotFoundException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.NOT_FOUND.error, errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.ACCOUNTING_SETTLEMENT.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminAccountingSettlementConflictException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.CONFLICT.errorCode;
  constructor() {
    super({ error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.CONFLICT.error, errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.CONFLICT.errorCode, message: 'ADMIN.ACCOUNTING_SETTLEMENT.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminAccountingSettlementDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.ACCOUNTING_SETTLEMENT.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminAccountingSettlementTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.ACCOUNTING_SETTLEMENT.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
