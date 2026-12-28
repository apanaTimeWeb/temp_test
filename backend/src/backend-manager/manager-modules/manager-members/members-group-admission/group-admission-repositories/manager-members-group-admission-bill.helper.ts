// RESPONSIBILITY: Authoritative group bill validation & balanced accrual double-entry per-member payment posting.
// FLOW: ManagerMembersGroupAdmissionRepository.createGroupAdmission -> manager-members-group-admission-bill.helper.ts

import { randomBytes, randomUUID } from 'node:crypto';

import { MANAGER_GROUP_ADMISSION_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import { ManagerGroupAdmissionValidationException } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import type { GroupOutboxEventItem } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-audit.helper.js';
import { SQL_QUERY_7 } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.constants.js';

import type { EntityManager } from 'typeorm';

const CASH_ACCOUNT_BY_MODE: Record<string, string> = {
  UPI: 'UPI_CLEARING', CARD: 'CARD_SETTLEMENT', BANK: 'BANK_SETTLEMENT', BANK_TRANSFER: 'BANK_SETTLEMENT',
};

export interface NormalizedGroupAmounts {
  readonly grossMinor: bigint;
  readonly discountMinor: bigint;
  readonly netMinor: bigint;
  readonly paidMinor: bigint;
  readonly dueMinor: bigint;
}

export function validateGroupBatchAmounts(params: {
  readonly planPriceMinor: string | number | null | undefined;
  readonly memberCount: number;
  readonly memberGrossMinors?: ReadonlyArray<bigint>;
  readonly discountMinor: number;
  readonly amountPaidMinor: number;
  readonly dueFeeMinor?: number;
}): NormalizedGroupAmounts {
  const count = BigInt(Math.max(1, params.memberCount));
  const unitPrice = params.planPriceMinor !== null && params.planPriceMinor !== undefined && /^\d+$/.test(String(params.planPriceMinor))
    ? BigInt(params.planPriceMinor)
    : 0n;
  const discountMinor = BigInt(Math.max(0, Math.trunc(params.discountMinor ?? 0)));
  const paidMinor = BigInt(Math.max(0, Math.trunc(params.amountPaidMinor ?? 0)));
  const reqDueMinor = params.dueFeeMinor !== undefined ? BigInt(Math.max(0, Math.trunc(params.dueFeeMinor))) : undefined;
  const expectedGross = params.memberGrossMinors && params.memberGrossMinors.length > 0
    ? params.memberGrossMinors.reduce((acc, v) => acc + v, 0n)
    : unitPrice * count;

  if (expectedGross > 0n) {
    if (discountMinor > expectedGross) {
      throw new ManagerGroupAdmissionValidationException('Group discount cannot exceed authoritative gross plan total');
    }
    const netMinor = expectedGross - discountMinor;
    if (paidMinor > netMinor) {
      throw new ManagerGroupAdmissionValidationException('Amount paid cannot exceed net group payable after discount');
    }
    const dueMinor = netMinor - paidMinor;
    if (reqDueMinor !== undefined && reqDueMinor !== dueMinor) {
      throw new ManagerGroupAdmissionValidationException('Submitted due fee does not match authoritative group bill');
    }
    return { grossMinor: expectedGross, discountMinor, netMinor, paidMinor, dueMinor };
  }

  const clientGross = paidMinor + (reqDueMinor ?? 0n) + discountMinor;
  const netMinor = clientGross - discountMinor;
  return { grossMinor: clientGross, discountMinor, netMinor, paidMinor, dueMinor: reqDueMinor ?? 0n };
}

async function postJournalPair(
  manager: EntityManager,
  p: { libraryId: string; branchId: string; sourceType: string; sourceId: string; entryDate: string; debitAccount: string; creditAccount: string; amountMinor: bigint; currency: string },
): Promise<void> {
  if (p.amountMinor <= 0n) return;
  await manager.query(
    `INSERT INTO public.ledger_entries (id, library_id, branch_id, source_type, source_id, entry_date, journal_id, account_id, direction, amount_minor_units, currency)
     VALUES ($1::uuid, $2::uuid, $8::uuid, $11, $9::uuid, $10::date, $3::uuid, $4, 'DEBIT', $5::bigint, $6),
            ($7::uuid, $2::uuid, $8::uuid, $11, $9::uuid, $10::date, $3::uuid, $12, 'CREDIT', $5::bigint, $6)`,
    [randomUUID(), p.libraryId, randomUUID(), p.debitAccount, p.amountMinor.toString(), p.currency, randomUUID(), p.branchId, p.sourceId, p.entryDate, p.sourceType, p.creditAccount],
  );
}

export async function postGroupMemberPaymentAndLedger(
  manager: EntityManager,
  p: {
    readonly libraryId: string; readonly branchId: string; readonly groupId: string; readonly groupName: string;
    readonly memberId: string; readonly joinDate: string; readonly currency: string; readonly paymentMode: string;
    readonly receivedBy: string; readonly receiptBase: string; readonly memberIndex: number;
    readonly baseMinor: bigint; readonly discountMinor: bigint; readonly paidMinor: bigint; readonly dueMinor: bigint;
    readonly outboxEvents: GroupOutboxEventItem[];
  },
): Promise<string | null> {
  if (p.baseMinor <= 0n && p.paidMinor <= 0n && p.dueMinor <= 0n) return null;
  const paymentId = randomUUID();
  const receiptNumber = `${p.receiptBase}-${String(p.memberIndex + 1).padStart(2, '0')}`;
  const status: 'PAID' | 'PENDING' = p.paidMinor > 0n ? 'PAID' : (p.dueMinor > 0n ? 'PENDING' : 'PAID');
  const cashAccount = CASH_ACCOUNT_BY_MODE[String(p.paymentMode).toUpperCase()] ?? 'CASH_RECEIPTS';
  await manager.query(SQL_QUERY_7, [
    paymentId, p.libraryId, p.branchId, receiptNumber, p.memberId, p.joinDate,
    p.paidMinor.toString(), p.currency, p.paymentMode, p.receivedBy,
    `Group admission: ${p.groupName}`.slice(0, 255), status,
  ]);
  await postJournalPair(manager, { libraryId: p.libraryId, branchId: p.branchId, sourceType: 'GROUP_ADMISSION', sourceId: paymentId, entryDate: p.joinDate, debitAccount: 'ACCOUNTS_RECEIVABLE', creditAccount: 'MEMBER_FEE_REVENUE', amountMinor: p.baseMinor, currency: p.currency });
  await postJournalPair(manager, { libraryId: p.libraryId, branchId: p.branchId, sourceType: 'PAYMENT_DISCOUNT', sourceId: paymentId, entryDate: p.joinDate, debitAccount: 'GROUP_DISCOUNT_EXPENSE', creditAccount: 'ACCOUNTS_RECEIVABLE', amountMinor: p.discountMinor, currency: p.currency });
  await postJournalPair(manager, { libraryId: p.libraryId, branchId: p.branchId, sourceType: 'GROUP_ADMISSION', sourceId: paymentId, entryDate: p.joinDate, debitAccount: cashAccount, creditAccount: 'ACCOUNTS_RECEIVABLE', amountMinor: p.paidMinor, currency: p.currency });
  p.outboxEvents.push({
    eventType: MANAGER_GROUP_ADMISSION_EVENTS.PAYMENT_CREATED, aggregateId: paymentId,
    payload: { paymentId, groupId: p.groupId, memberId: p.memberId, branchId: p.branchId, receiptNumber, amountMinor: p.paidMinor.toString(), dueMinor: p.dueMinor.toString(), status, currency: p.currency, mode: p.paymentMode },
  });
  return receiptNumber;
}

export function resolveGroupMemberUnitGrossMinor(p: {
  readonly basePriceMinor: bigint;
  readonly durationDays: number;
  readonly shiftSelectionMode: string;
  readonly shiftRatesMinor?: Record<string, unknown> | null;
  readonly shiftName?: string | null;
  readonly hasLocker: boolean;
  readonly lockerMonthlyMinor: bigint;
  readonly seatCode?: string | null;
  readonly zoneLabel?: string | null;
  readonly reservedCabinMonthlyMinor: bigint;
}): bigint {
  let effectivePlanMinor = p.basePriceMinor;
  if (p.shiftSelectionMode !== 'ALL_COMBO' && p.shiftRatesMinor && typeof p.shiftRatesMinor === 'object' && p.shiftName?.trim()) {
    const raw = p.shiftName.trim().toLowerCase();
    const compact = raw.replace(/[^a-z0-9]/g, '');
    const candidates = [raw, compact, compact.includes('full') ? 'fullday' : '', compact.includes('morning') ? 'morning' : '', compact.includes('afternoon') ? 'afternoon' : '', compact.includes('evening') ? 'evening' : '', compact.includes('night') ? 'night' : ''].filter(Boolean);
    for (const [k, v] of Object.entries(p.shiftRatesMinor)) {
      const keyNorm = k.toLowerCase().replace(/[^a-z0-9]/g, '');
      const n = Number(v);
      if ((candidates.includes(k.toLowerCase()) || candidates.includes(keyNorm)) && Number.isSafeInteger(n) && n >= 0) {
        effectivePlanMinor = BigInt(n);
        break;
      }
    }
  }
  const days = BigInt(Math.max(1, Math.trunc(p.durationDays || 30)));
  const proRate = (monthlyMinor: bigint): bigint => (monthlyMinor * days + 15n) / 30n;
  const lockerAdd = p.hasLocker && p.lockerMonthlyMinor > 0n ? proRate(p.lockerMonthlyMinor) : 0n;
  const isReservedCabin = /\b(cabin|reserved|private)\b/i.test(`${p.seatCode ?? ''} ${p.zoneLabel ?? ''}`);
  const cabinAdd = isReservedCabin && p.reservedCabinMonthlyMinor > 0n ? proRate(p.reservedCabinMonthlyMinor) : 0n;
  return effectivePlanMinor + lockerAdd + cabinAdd;
}

export function buildGroupReceiptBase(joinDate: string): string {
  return `RCP-GRP-${joinDate.replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
}
