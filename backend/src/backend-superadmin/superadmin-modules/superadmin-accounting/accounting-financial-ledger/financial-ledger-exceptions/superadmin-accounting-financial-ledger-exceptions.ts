// RESPONSIBILITY: Typed HTTP exception classes with structured domain error codes for accounting-financial-ledger (Rule 6, Rule 64).
// FLOW: accounting-financial-ledger services/repositories -> SuperadminAccountingFinancialLedger*Exception -> Global Exception Filter

import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';

import { SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-constants/superadmin-accounting-financial-ledger-constants.js';

/**
 * Thrown when an actor lacks required superadmin ledger permissions.
 * Intent: Enforce explicit RBAC denial at the service authorization boundary.
 * Edge Cases: Missing or empty permission sets.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 403 Forbidden.
 */
export class SuperadminAccountingFinancialLedgerForbiddenException extends ForbiddenException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.FORBIDDEN,
    message = 'Insufficient permissions for platform financial ledger access.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when ledger query or command inputs fail domain/DTO validation.
 * Intent: Fail fast on malformed UUIDs, pagination bounds, or idempotency keys.
 * Edge Cases: Non-UUID libraryId or malformed UUIDv4 idempotency key.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 400 Bad Request.
 */
export class SuperadminAccountingFinancialLedgerValidationException extends BadRequestException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.VALIDATION_FAILED,
    message = 'Invalid financial ledger request parameters.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when posting source verification or currency policy fails.
 * Intent: Reject unverified posting sources or unsupported currencies before persistence.
 * Edge Cases: Source ID mismatch, unverified actor ID, unsupported ISO-4217 currency.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 422 Unprocessable Entity.
 */
export class SuperadminAccountingFinancialLedgerUnprocessableException extends UnprocessableEntityException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.SOURCE_UNVERIFIED,
    message = 'Ledger posting source or currency cannot be processed.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when the target library tenant record is missing or soft-deleted.
 * Intent: Prevent ledger entries from referencing non-existent or retired libraries.
 * Edge Cases: Soft-deleted library row or invalid libraryId.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 404 Not Found.
 */
export class SuperadminAccountingFinancialLedgerLibraryUnavailableException extends NotFoundException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.LIBRARY_UNAVAILABLE,
    message = 'Target library is unavailable for ledger posting.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}

/**
 * Thrown when an internal transaction or PostgreSQL persistence invariant fails.
 * Intent: Surface database or transaction-boundary failures explicitly without silent empty fallbacks.
 * Edge Cases: Inactive QueryRunner transaction or PostgreSQL query error.
 * Side Effects: None.
 * AI Notes: Maps to HTTP 500 Internal Server Error.
 */
export class SuperadminAccountingFinancialLedgerInternalException extends InternalServerErrorException {
  readonly errorCode: string;

  constructor(
    errorCode: string = SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.QUERY_FAILED,
    message = 'Internal financial ledger persistence failure.',
  ) {
    super({ message, errorCode });
    this.errorCode = errorCode;
    this.message = `${errorCode}: ${message}`;
  }
}
