import type {
  AdminFinanceDemoReferrer,
  ReferralPayoutVoucher,
} from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { displayValue } from '@/lib/display_value';

function stableNumericIdFromKey(rawKey: string, fallbackIdx: number): number {
  const key = rawKey.trim();
  if (!key) return fallbackIdx + 1;
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) { hash ^= key.charCodeAt(i); hash = Math.imul(hash, 0x01000193); }
  return (hash >>> 1) > 0 ? hash >>> 1 : fallbackIdx + 1;
}

export function mapReferrerRow(r: Record<string, unknown>, idx: number, selectedBranchName: string | undefined, uuidMap: Record<number, string>): AdminFinanceDemoReferrer {
  const rawIdStr = r.id != null ? String(r.id) : '';
  const numericId = typeof r.id === 'number' && Number.isFinite(r.id) ? r.id : stableNumericIdFromKey(rawIdStr, idx);
  uuidMap[numericId] = rawIdStr || String(numericId);
  const rawName = r.referrerName;
  const rawCode = r.referrerCode;
  const currency = typeof r.currency === 'string' && r.currency.trim() ? r.currency.trim().toUpperCase() : 'INR';
  const branch = typeof r.branchName === 'string' && r.branchName.trim().length > 0 ? r.branchName.trim() : undefined;
  const phone = typeof r.referrerPhone === 'string' && r.referrerPhone.trim() ? r.referrerPhone.trim() : undefined;
  const lv = r.latestVoucher && typeof r.latestVoucher === 'object' ? (r.latestVoucher as Record<string, unknown>) : null;
  const studentName = displayValue(typeof rawName === 'string' ? rawName : rawName != null ? String(rawName) : null);
  const smartId = displayValue(typeof rawCode === 'string' ? rawCode : rawCode != null ? String(rawCode) : null);

  return {
    id: numericId,
    name: studentName,
    smartId,
    referredNames: Array.isArray(r.referredMemberNames) ? (r.referredMemberNames as string[]) : [],
    bonusEarned: r.bonusEarnedMinor !== undefined ? Number(r.bonusEarnedMinor) : Number(r.bonusEarned ?? 0),
    redeemed: r.redeemedMinor !== undefined ? Number(r.redeemedMinor) : Number(r.redeemed ?? 0),
    balance: r.balanceMinor !== undefined ? Number(r.balanceMinor) : Number(r.balance ?? 0),
    currency,
    branchId: typeof r.branchId === 'string' && r.branchId.trim() ? r.branchId : undefined,
    branch,
    phone,
    ...(lv && lv.id
      ? {
          latestVoucher: buildReferralPayoutVoucher({
            voucherId: String(lv.id),
            referrerId: numericId,
            target: {
              id: numericId,
              name: studentName,
              smartId,
              referredNames: [],
              bonusEarned: 0,
              redeemed: 0,
              balance: 0,
              branch,
              phone,
              currency,
            },
            selectedBranchName,
            amountMinor: Number(lv.amountMinor ?? 0),
            currency: typeof lv.currency === 'string' ? lv.currency : currency,
            mode: String(lv.mode ?? '').toUpperCase() === 'CASH_UPI' ? 'cash_upi' : 'fee_adjustment',
            subChannel:
              typeof lv.subChannel === 'string' && lv.subChannel.trim()
                ? lv.subChannel.trim()
                : String(lv.mode ?? '').toUpperCase() === 'CASH_UPI'
                  ? lv.utrReference
                    ? 'UPI Transfer'
                    : 'Counter Cash Handover'
                  : 'Fee Credit Note',
            utrReference: typeof lv.utrReference === 'string' && lv.utrReference ? lv.utrReference : undefined,
            studentUpi: typeof lv.studentUpi === 'string' && lv.studentUpi.trim() ? lv.studentUpi.trim() : undefined,
            invoiceCreditNote: typeof lv.invoiceCreditNote === 'string' && lv.invoiceCreditNote.trim() ? lv.invoiceCreditNote.trim() : undefined,
            disbursedAt: typeof lv.issuedAt === 'string' ? lv.issuedAt.slice(0, 10) : undefined,
            authorizedBy: typeof lv.authorizedBy === 'string' && lv.authorizedBy.trim() ? lv.authorizedBy.trim() : '—',
            notes: typeof lv.notes === 'string' ? lv.notes : '',
          }),
        }
      : {}),
  };
}

export function buildReferralPayoutVoucher(input: {
  voucherId: string;
  referrerId: number;
  target: AdminFinanceDemoReferrer | undefined;
  selectedBranchName: string | undefined;
  amountMinor: number;
  currency?: string;
  mode: 'fee_adjustment' | 'cash_upi';
  notes: string;
  authorizedBy: string;
  subChannel?: string;
  utrReference?: string;
  studentUpi?: string;
  invoiceCreditNote?: string;
  disbursedAt?: string;
}): ReferralPayoutVoucher {
  return {
    voucherId: input.voucherId,
    referrerId: input.referrerId,
    studentName: displayValue(input.target?.name ?? null),
    smartId: displayValue(input.target?.smartId ?? null),
    studentPhone: input.target?.phone,
    branch: displayValue(input.target?.branch ?? input.selectedBranchName ?? null),
    amountMinor: input.amountMinor,
    currency: input.currency ?? input.target?.currency ?? 'INR',
    mode: input.mode,
    subChannel: input.subChannel,
    utrReference: input.utrReference,
    studentUpi: input.studentUpi,
    invoiceCreditNote: input.invoiceCreditNote,
    disbursedAt:
      input.disbursedAt ||
      new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    authorizedBy: input.authorizedBy,
    notes: input.notes,
  };
}

