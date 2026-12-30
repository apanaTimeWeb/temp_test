// RESPONSIBILITY: Transactional write helpers for renewal locking, blacklist checks, currency/discount guards, and fine settlement.
// FLOW: ManagerFinanceRenewalsRepository | csv-import.helper -> manager-finance-renewals-write.helper.ts -> PostgreSQL

import {
  ManagerFinanceRenewalsConflictException,
  ManagerFinanceRenewalsForbiddenException,
  ManagerFinanceRenewalsNotFoundException,
  ManagerFinanceRenewalsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';
import { parseSafeRenewalMinor } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

export interface LockedRenewalMember {
  id: string;
  branch_id: string;
  shift_id: string | null;
  plan_id: string | null;
  seat_id: string | null;
  status?: string;
  expiry_date: string | null;
  currency: string;
  phone?: string | null;
  due_fee_minor_text?: string | null;
}

export interface RenewalPlanRow {
  id: string;
  price_minor_text: string;
  duration_days: number;
  currency: string;
  applicable_shift_ids?: unknown;
  shift_selection_mode?: string | null;
}

export async function isMemberBlacklistedTx(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  branchId: string,
  phone: string | null | undefined,
  businessDate: string,
): Promise<boolean> {
  const digits = (phone ?? '').replace(/\D/g, '').slice(-10);
  const blRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries bl
      WHERE bl.library_id = $1::uuid AND bl.status::text = 'BLACKLISTED' AND bl.deleted_at IS NULL
        AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= $5::date)
        AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = $3::uuid)
        AND (bl.member_id = $2::uuid OR ($4::text <> '' AND LENGTH($4::text) >= 7 AND RIGHT(REGEXP_REPLACE(COALESCE(bl.phone, ''), '\\D', '', 'g'), 10) = $4::text))
      LIMIT 1`,
    [libraryId, memberId, branchId, digits, businessDate],
  )) as Array<{ id: string }>;
  return blRows.length > 0;
}

export async function lockMemberForRenewalTx(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  actor: ManagerRenewalsActorContext,
  businessDate: string,
): Promise<LockedRenewalMember> {
  const rows = (await manager.query(
    `SELECT id, branch_id, shift_id, plan_id, seat_id, status::text AS status, expiry_date::text, currency, phone,
            COALESCE(due_fee_minor, 0)::bigint::text AS due_fee_minor_text
       FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, memberId],
  )) as LockedRenewalMember[];
  const member = rows[0];
  if (!member) throw new ManagerFinanceRenewalsNotFoundException('Member not found');
  if (actor.actorBranchId && member.branch_id !== actor.actorBranchId) {
    throw new ManagerFinanceRenewalsForbiddenException('Cross-branch access denied');
  }
  if ((member.status ?? '').toUpperCase() === 'BLOCKED') {
    throw new ManagerFinanceRenewalsConflictException('Blacklisted/blocked member cannot be renewed');
  }
  if (await isMemberBlacklistedTx(manager, libraryId, member.id, member.branch_id, member.phone, businessDate)) {
    throw new ManagerFinanceRenewalsConflictException('Blacklisted member cannot be renewed');
  }
  return member;
}

export async function resolvePlanForRenewalTx(
  manager: EntityManager,
  libraryId: string,
  planId: string | null,
  branchId?: string,
): Promise<RenewalPlanRow> {
  if (!planId) {
    throw new ManagerFinanceRenewalsValidationException(
      'Member has no assigned plan; select an active membership plan or choose Manual / Without Plan renewal.',
    );
  }
  const rows = (await manager.query(
    `SELECT id, COALESCE(price_minor, 0)::bigint::text AS price_minor_text, duration_days, currency,
            status::text AS status, branch_applicability,
            applicable_shift_ids, COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS shift_selection_mode
       FROM public.admin_membership_plans
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
    [libraryId, planId],
  )) as Array<RenewalPlanRow & { status?: string; branch_applicability?: string | null }>;
  const plan = rows[0];
  if (!plan) throw new ManagerFinanceRenewalsNotFoundException('Membership plan not found');
  if (plan.status && plan.status.toUpperCase() !== 'ACTIVE') {
    throw new ManagerFinanceRenewalsConflictException('Selected membership plan is inactive');
  }
  if (branchId && plan.branch_applicability && plan.branch_applicability.trim() && plan.branch_applicability.trim().toUpperCase() !== 'ALL' && plan.branch_applicability.trim().toUpperCase() !== 'ALL BRANCHES') {
    const brRows = (await manager.query(
      `SELECT LOWER(id::text) AS id, LOWER(COALESCE(name, '')) AS name, LOWER(COALESCE(code, '')) AS code
         FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string; name: string; code: string }>;
    const allowedTokens = plan.branch_applicability.split(',').map((b) => b.trim().toLowerCase()).filter(Boolean);
    const br = brRows[0];
    const matches = allowedTokens.includes(branchId.trim().toLowerCase()) || (br && (allowedTokens.includes(br.name) || allowedTokens.includes(br.code)));
    if (!matches) {
      throw new ManagerFinanceRenewalsConflictException('Selected membership plan is not applicable to this branch');
    }
  }
  return plan;
}

/** Enforces admin_membership_plans shift-binding rules during renewal checkout. */
export function assertRenewalPlanShiftEligibility(
  plan: RenewalPlanRow,
  memberShiftId: string | null,
): void {
  const boundIds = Array.isArray(plan.applicable_shift_ids)
    ? Array.from(new Set(plan.applicable_shift_ids.map((v) => String(v).trim().toLowerCase()).filter(Boolean)))
    : [];
  const mode = String(plan.shift_selection_mode ?? 'ALL_SHIFTS').toUpperCase();
  if (boundIds.length === 0 || mode === 'ALL_SHIFTS') return;
  if (!memberShiftId || !boundIds.includes(memberShiftId.trim().toLowerCase())) {
    throw new ManagerFinanceRenewalsConflictException(
      'Selected membership plan is not eligible for this member\'s assigned shift.',
    );
  }
  if (mode === 'ALL_COMBO' && boundIds.length > 1) {
    throw new ManagerFinanceRenewalsConflictException(
      'Multi-shift combo plan cannot be applied to a single-shift renewal; choose a matching plan or Manual renewal.',
    );
  }
}

/** Computes BigInt pro-rata manual renewal fee from the member's branch shift rate (monthly × days / 30). */
export async function resolveManualRenewalShiftPricingTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  shiftId: string | null,
  durationDays: number,
  fallbackCurrency: string | null | undefined,
): Promise<{ basePriceBig: bigint; currency: string; durationDays: number }> {
  const safeDays = Math.min(3650, Math.max(1, Math.trunc(durationDays || 30)));
  if (!shiftId) {
    return { basePriceBig: 0n, currency: (fallbackCurrency ?? 'INR').trim().toUpperCase(), durationDays: safeDays };
  }
  const rows = (await manager.query(
    `SELECT COALESCE(monthly_price_minor, 0)::bigint::text AS price_minor_text, currency
       FROM public.admin_shifts
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId, shiftId],
  )) as Array<{ price_minor_text?: string; currency?: string }>;
  const monthlyBig = parseSafeRenewalMinor(rows[0]?.price_minor_text ?? '0', 'monthly_price_minor');
  const basePriceBig = monthlyBig > 0n ? (monthlyBig * BigInt(safeDays) + 15n) / 30n : 0n;
  return {
    basePriceBig,
    currency: (rows[0]?.currency ?? fallbackCurrency ?? 'INR').trim().toUpperCase(),
    durationDays: safeDays,
  };
}

export function assertCurrencyAndDiscount(
  memberCurrency: string | null | undefined,
  planCurrency: string | null | undefined,
  planPriceBig: bigint,
  discountBig: bigint,
): string {
  const mCurr = (memberCurrency ?? 'INR').trim().toUpperCase();
  const pCurr = (planCurrency ?? 'INR').trim().toUpperCase();
  if (mCurr !== pCurr) {
    throw new ManagerFinanceRenewalsConflictException(`Plan currency (${pCurr}) does not match member currency (${mCurr})`);
  }
  if (discountBig < 0n || discountBig > planPriceBig) {
    throw new ManagerFinanceRenewalsValidationException('Discount cannot exceed plan price');
  }
  return pCurr;
}

/**
 * Locks requested open fines, verifies payment covers their exact remaining net due,
 * increments paid_minor/revision, and preserves existing payment_id linkage.
 */
export async function settleRenewalFinesTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  paymentId: string,
  fineIds: readonly string[],
  paidBig: bigint,
  memberCurrency?: string,
): Promise<bigint> {
  const uniqueIds = Array.from(new Set(fineIds));
  if (uniqueIds.length === 0) return 0n;

  const fines = (await manager.query(
    `SELECT id,
            COALESCE(amount_minor, 0)::bigint::text AS amount_minor_text,
            COALESCE(waived_minor, 0)::bigint::text AS waived_minor_text,
            COALESCE(paid_minor, 0)::bigint::text AS paid_minor_text,
            currency
       FROM public.manager_fines
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND id = ANY($4::uuid[])
        AND status::text IN ('PENDING', 'PARTIAL', 'OVERDUE') AND deleted_at IS NULL
      FOR UPDATE`,
    [libraryId, branchId, memberId, uniqueIds],
  )) as Array<{ id: string; amount_minor_text: string; waived_minor_text: string; paid_minor_text: string; currency?: string }>;

  if (fines.length !== uniqueIds.length) {
    throw new ManagerFinanceRenewalsConflictException('One or more linked fines are missing, already settled, or belong to another member');
  }

  let fineTotalBig = 0n;
  const normalizedMemberCurr = (memberCurrency ?? 'INR').trim().toUpperCase();
  const settlements: Array<{ id: string; dueBig: bigint; currency: string }> = [];
  for (const fine of fines) {
    const fineCurr = (fine.currency || 'INR').trim().toUpperCase();
    if (memberCurrency && fineCurr !== normalizedMemberCurr) {
      throw new ManagerFinanceRenewalsConflictException(`Fine currency (${fineCurr}) does not match member currency (${normalizedMemberCurr})`);
    }
    const amountBig = parseSafeRenewalMinor(fine.amount_minor_text, 'amount_minor');
    const waivedBig = parseSafeRenewalMinor(fine.waived_minor_text, 'waived_minor');
    const alreadyPaidBig = parseSafeRenewalMinor(fine.paid_minor_text, 'paid_minor');
    const dueBig = amountBig > waivedBig + alreadyPaidBig ? amountBig - waivedBig - alreadyPaidBig : 0n;
    if (dueBig <= 0n) {
      throw new ManagerFinanceRenewalsConflictException(`Fine ${fine.id} has no remaining payable balance`);
    }
    fineTotalBig += dueBig;
    settlements.push({ id: fine.id, dueBig, currency: fine.currency || 'INR' });
  }

  if (paidBig < fineTotalBig) {
    throw new ManagerFinanceRenewalsValidationException(
      `Payment amount must cover linked open fines (${fineTotalBig.toString()} minor units)`,
    );
  }

  for (const s of settlements) {
    await manager.query(
      `INSERT INTO public.manager_fine_payments (id, library_id, branch_id, fine_id, payment_id, amount_minor, currency)
       VALUES (gen_random_uuid(), $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::bigint, $6)`,
      [libraryId, branchId, s.id, paymentId, s.dueBig.toString(), s.currency],
    );
    await manager.query(
      `UPDATE public.manager_fines
          SET paid_minor = COALESCE(paid_minor, 0) + $5::bigint,
              status = 'PAID'::public.manager_fines_status_enum,
              payment_id = COALESCE(payment_id, $4::uuid),
              paid_at = NOW(),
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, memberId, paymentId, s.dueBig.toString(), s.id],
    );
  }
  return fineTotalBig;
}
