// RESPONSIBILITY: Atomic admin_refunds conflict guard and balanced double-entry ledger helpers for security deposits.
// FLOW: ManagerFinanceSecurityDepositsRepository -> manager-finance-security-deposits-ledger.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { ManagerFinanceSecurityDepositsConflictException } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerDepositRefundMode } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';

const ACTOR_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Resolves a verified actor UUID into a human display name without storing raw UUIDs in processed_by. */
export async function resolveDepositActorDisplayName(
  manager: EntityManager,
  libraryId: string,
  actorId: string | undefined,
): Promise<string> {
  const raw = actorId?.trim() ?? '';
  if (!raw) return 'Manager';
  if (!ACTOR_UUID_RE.test(raw)) return raw.slice(0, 120);
  const staffRows = (await manager.query(
    `SELECT NULLIF(BTRIM(name), '') AS "displayName"
       FROM public.admin_staff
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND (id = $2::uuid OR master_user_id = $2::uuid)
      LIMIT 1`,
    [libraryId, raw],
  )) as Array<{ displayName?: string | null }>;
  if (staffRows[0]?.displayName) return staffRows[0].displayName.slice(0, 120);
  const userRows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), '')) AS "displayName"
       FROM public.users
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [raw],
  )) as Array<{ displayName?: string | null }>;
  return userRows[0]?.displayName?.slice(0, 120) || 'Manager';
}

const CLEARING_ACCOUNTS: Readonly<Record<string, string>> = Object.freeze({
  UPI: 'UPI_CLEARING',
  CARD: 'CARD_SETTLEMENT',
  BANK: 'BANK_SETTLEMENT',
  BANK_TRANSFER: 'BANK_SETTLEMENT',
  CASH: 'CASH_RECEIPTS',
});

/** Locks and rejects if an active or settled admin_refunds row already exists for this security deposit. */
export async function assertNoActiveAdminRefund(
  manager: EntityManager,
  libraryId: string,
  depositId: string,
): Promise<void> {
  const existing = (await manager.query(
    `SELECT id::text AS id, status::text AS status
       FROM public.admin_refunds
      WHERE library_id = $1::uuid
        AND security_deposit_id = $2::uuid
        AND status::text IN ('PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED')
        AND deleted_at IS NULL
      LIMIT 1
      FOR UPDATE`,
    [libraryId, depositId],
  )) as Array<{ id: string; status: string }>;
  if (existing.length > 0) {
    throw new ManagerFinanceSecurityDepositsConflictException(
      `An active or completed refund request already exists (${existing[0].status}) for this deposit`,
    );
  }
}

/** Posts balanced DEBIT <clearingAccount> / CREDIT SECURITY_DEPOSIT_LIABILITY when collecting a deposit. */
export async function postDepositCollectLedger(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly depositId: string;
    readonly amountBig: bigint;
    readonly mode: ManagerDepositRefundMode;
    readonly currency: string;
    readonly businessDate: string;
  },
): Promise<void> {
  if (input.amountBig <= 0n) return;
  const journalId = randomUUID();
  const amount = input.amountBig.toString();
  const debitAcct = CLEARING_ACCOUNTS[String(input.mode).toUpperCase()] ?? 'CASH_RECEIPTS';
  await manager.query(
    `INSERT INTO public.ledger_entries (
       id, library_id, branch_id, source_type, source_id, entry_date,
       journal_id, account_id, direction, amount_minor_units, currency
     ) VALUES
       ($1::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT', $4::uuid, $5::date, $6::uuid, $10, 'DEBIT', $7::bigint, $8),
       ($9::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT', $4::uuid, $5::date, $6::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'CREDIT', $7::bigint, $8)`,
    [randomUUID(), input.libraryId, input.branchId, input.depositId, input.businessDate, journalId, amount, input.currency, randomUUID(), debitAcct],
  );
}

/** Posts balanced DEBIT SECURITY_DEPOSIT_LIABILITY / CREDIT DEPOSIT_FORFEIT_INCOME for an incremental deduction. */
export async function postDepositDeductionLedger(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly depositId: string;
    readonly amountBig: bigint;
    readonly currency: string;
    readonly businessDate: string;
  },
): Promise<void> {
  if (input.amountBig <= 0n) return;
  const journalId = randomUUID();
  const amount = input.amountBig.toString();
  await manager.query(
    `INSERT INTO public.ledger_entries (
       id, library_id, branch_id, source_type, source_id, entry_date,
       journal_id, account_id, direction, amount_minor_units, currency
     ) VALUES
       ($1::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT', $4::uuid, $5::date, $6::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $7::bigint, $8),
       ($9::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT', $4::uuid, $5::date, $6::uuid, 'DEPOSIT_FORFEIT_INCOME', 'CREDIT', $7::bigint, $8)`,
    [randomUUID(), input.libraryId, input.branchId, input.depositId, input.businessDate, journalId, amount, input.currency, randomUUID()],
  );
}

/** Posts balanced DEBIT SECURITY_DEPOSIT_LIABILITY / CREDIT <clearingAccount> for remaining refundable payout. */
export async function postDepositRefundLedger(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly depositId: string;
    readonly refundableBig: bigint;
    readonly mode: ManagerDepositRefundMode;
    readonly currency: string;
    readonly businessDate: string;
  },
): Promise<void> {
  if (input.refundableBig <= 0n) return;
  const journalId = randomUUID();
  const amount = input.refundableBig.toString();
  const creditAcct = CLEARING_ACCOUNTS[String(input.mode).toUpperCase()] ?? 'CASH_RECEIPTS';
  await manager.query(
    `INSERT INTO public.ledger_entries (
       id, library_id, branch_id, source_type, source_id, entry_date,
       journal_id, account_id, direction, amount_minor_units, currency
     ) VALUES
       ($1::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT', $4::uuid, $5::date, $6::uuid, 'SECURITY_DEPOSIT_LIABILITY', 'DEBIT', $7::bigint, $8),
       ($9::uuid, $2::uuid, $3::uuid, 'SECURITY_DEPOSIT', $4::uuid, $5::date, $6::uuid, $10, 'CREDIT', $7::bigint, $8)`,
    [randomUUID(), input.libraryId, input.branchId, input.depositId, input.businessDate, journalId, amount, input.currency, randomUUID(), creditAcct],
  );
}
