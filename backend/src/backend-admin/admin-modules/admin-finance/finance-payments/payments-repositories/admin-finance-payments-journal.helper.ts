// RESPONSIBILITY: Posts balanced double-entry payment/reversal journals splitting MEMBER_FEE_REVENUE and FINE_REVENUE (S12 #2).
// FLOW: admin-finance-payments-write.repository.ts -> postPaymentRevenueJournal -> PostgreSQL (public.ledger_entries)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';

const PAYMENT_MODE_LEDGER: Record<string, string> = {
  CASH: 'CASH_RECEIPTS',
  UPI: 'UPI_CLEARING',
  CARD: 'CARD_SETTLEMENT',
  BANK: 'BANK_SETTLEMENT',
  BANK_TRANSFER: 'BANK_SETTLEMENT',
};

export interface PaymentRevenueJournalParams {
  readonly libraryId: string;
  readonly branchId: string;
  readonly paymentId: string;
  readonly paymentDate: string;
  readonly sourceType: 'PAYMENT' | 'PAYMENT_REVERSAL';
  readonly mode?: string | null;
  readonly amountMinor: bigint;
  /** Portion of amountMinor settling already-accrued ACCOUNTS_RECEIVABLE (prevents double-revenue under Accrual). */
  readonly receivableSettledMinor?: bigint;
  readonly lateFeeMinor: bigint;
  readonly currency: string;
}

export async function postPaymentRevenueJournal(
  manager: EntityManager,
  params: PaymentRevenueJournalParams,
): Promise<void> {
  const totalMinor = params.amountMinor + params.lateFeeMinor;
  if (totalMinor <= 0n) return;
  const journalId = randomUUID();
  const assetAccount = PAYMENT_MODE_LEDGER[(params.mode ?? 'CASH').trim().toUpperCase()] ?? 'CASH_RECEIPTS';
  const isReversal = params.sourceType === 'PAYMENT_REVERSAL';
  const assetDir = isReversal ? 'CREDIT' : 'DEBIT';
  const revDir = isReversal ? 'DEBIT' : 'CREDIT';
  const clampedAr = params.receivableSettledMinor !== undefined && params.receivableSettledMinor > 0n
    ? (params.receivableSettledMinor > params.amountMinor ? params.amountMinor : params.receivableSettledMinor)
    : 0n;
  const directRevMinor = params.amountMinor - clampedAr;

  const values: string[] = [];
  const sqlParams: unknown[] = [];
  const pushRow = (account: string, direction: 'DEBIT' | 'CREDIT', amount: bigint) => {
    const base = sqlParams.length;
    sqlParams.push(
      randomUUID(), params.libraryId, params.branchId, params.sourceType, params.paymentId,
      params.paymentDate, journalId, account, direction, amount.toString(), params.currency,
    );
    values.push(
      `($${base + 1}::uuid, $${base + 2}::uuid, $${base + 3}::uuid, $${base + 4}, $${base + 5}::uuid, $${base + 6}::date, $${base + 7}::uuid, $${base + 8}, $${base + 9}, $${base + 10}::bigint, $${base + 11})`,
    );
  };

  pushRow(assetAccount, assetDir, totalMinor);
  if (clampedAr > 0n) pushRow('ACCOUNTS_RECEIVABLE', revDir, clampedAr);
  if (directRevMinor > 0n) pushRow('MEMBER_FEE_REVENUE', revDir, directRevMinor);
  if (params.lateFeeMinor > 0n) pushRow('FINE_REVENUE', revDir, params.lateFeeMinor);

  await manager.query(
    `INSERT INTO public.ledger_entries
       (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
     VALUES ${values.join(', ')}`,
    sqlParams,
  );
}
