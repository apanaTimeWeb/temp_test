// RESPONSIBILITY: Internal posting composition only; host port must resolve authoritative settled source and chart.
// FLOW: controller/service callers -> SuperadminAccountingFinancialLedgerPostService -> AuthorizedPlatformPosting | RetryPort | SuperadminAccountingFinancialLedgerWriteRepository

import { createHash } from 'node:crypto';

import { SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-constants/superadmin-accounting-financial-ledger-constants.js';
import {
  isLedgerUuid,
  snapshotJournal,
  type LedgerJournal,
} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-domain/superadmin-accounting-financial-ledger-journal.domain.js';
import {
  SuperadminAccountingFinancialLedgerUnprocessableException,
  SuperadminAccountingFinancialLedgerValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-exceptions/superadmin-accounting-financial-ledger-exceptions.js';
import { SuperadminAccountingFinancialLedgerWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-repositories/superadmin-accounting-financial-ledger-write.repository.js';

import type { EntityManager } from 'typeorm';

type Receipt = { id: string; revision: number };

export interface AuthorizedPlatformPosting {
  resolve(sourceId: string): Promise<{ actorId: string; journal: LedgerJournal }>;
  supportsCurrency(currency: string): Promise<boolean>;
}

interface RetryPort {
  run(
    i: { actorId: string; scopeKey: string; operation: string; key: string; fingerprint: string },
    fn: (manager: EntityManager) => Promise<Receipt>,
  ): Promise<Receipt>;
}

const v4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * Internal posting service for immutable double-entry platform ledger journals.
 * Intent: Validate idempotency key, resolve authoritative settled source, verify currency policy, and persist atomically.
 * Edge Cases: Snapshots actorId and journal scalars before any async currency check to prevent TOCTOU mutations.
 * Side Effects: Writes balanced journal and entry rows inside RetryPort's transaction boundary.
 * AI Notes: Requires UUIDv4 idempotency key per Rule 103.
 */
export class SuperadminAccountingFinancialLedgerPostService {
  constructor(
    private readonly authority: AuthorizedPlatformPosting,
    private readonly retry: RetryPort,
    private readonly repository: SuperadminAccountingFinancialLedgerWriteRepository,
  ) {}

  /**
   * @description Posts a balanced double-entry journal for an authoritative settled source.
   * @param sourceId - Authoritative source UUID.
   * @param key - UUIDv4 idempotency key.
   * @returns Promise resolving to the persisted journal ID and revision.
   * @throws SuperadminAccountingFinancialLedgerValidationException if the idempotency key is not a valid UUIDv4.
   * @throws SuperadminAccountingFinancialLedgerUnprocessableException if source or currency verification fails.
   */
  async post(sourceId: string, key: string): Promise<Receipt> {
    if (typeof key !== 'string' || !v4.test(key)) {
      throw new SuperadminAccountingFinancialLedgerValidationException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.IDEMPOTENCY_KEY_INVALID,
        'Idempotency key must be a valid UUIDv4.',
      );
    }
    if (!isLedgerUuid(sourceId)) {
      throw new SuperadminAccountingFinancialLedgerUnprocessableException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.SOURCE_UNVERIFIED,
      );
    }
    const resolved = await this.authority.resolve(sourceId);
    if (!resolved || typeof resolved !== 'object') {
      throw new SuperadminAccountingFinancialLedgerUnprocessableException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.SOURCE_UNVERIFIED,
      );
    }
    const actorId = resolved.actorId;
    if (!isLedgerUuid(actorId)) {
      throw new SuperadminAccountingFinancialLedgerUnprocessableException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.SOURCE_UNVERIFIED,
      );
    }
    const journal = snapshotJournal(resolved.journal);
    if (journal.sourceId !== sourceId) {
      throw new SuperadminAccountingFinancialLedgerUnprocessableException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.SOURCE_UNVERIFIED,
      );
    }
    if ((await this.authority.supportsCurrency(journal.currency)) !== true) {
      throw new SuperadminAccountingFinancialLedgerUnprocessableException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.CURRENCY_UNSUPPORTED,
      );
    }
    const fingerprint = createHash('sha256').update(JSON.stringify(journal)).digest('hex');
    return this.retry.run(
      { actorId, scopeKey: journal.libraryId, operation: 'accounting.platform.ledger.post', key, fingerprint },
      (m) => this.repository.insert(m, journal),
    );
  }
}
