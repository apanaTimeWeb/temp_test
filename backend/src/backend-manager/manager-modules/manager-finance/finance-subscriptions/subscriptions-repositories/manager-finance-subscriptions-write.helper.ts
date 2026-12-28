// RESPONSIBILITY: Transactional SQL guards for member locks, blacklist checks, resource release on cancel, and exact plan/shift pricing.
// FLOW: ManagerFinanceSubscriptionsRepository -> manager-finance-subscriptions-write.helper.ts -> PostgreSQL

import {
  ManagerFinanceSubscriptionsConflictException,
  ManagerFinanceSubscriptionsNotFoundException,
  ManagerFinanceSubscriptionsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';
import { parseSafeSubMinor } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions.mapper.js';

import type { EntityManager } from 'typeorm';

const ACTOR_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Resolves a verified actor UUID into a human display name for admin_payments.received_by. */
export async function resolveSubscriptionActorDisplayName(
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

export interface LockedSubMemberRow {
  readonly id: string;
  readonly status: string;
  readonly phone: string | null;
  readonly currency: string;
  readonly due_fee_minor_text: string;
  readonly seat_id: string | null;
  readonly locker_id: string | null;
}

export interface SubscriptionPlanRow {
  readonly id: string;
  readonly name: string;
  readonly price_minor_text: string;
  readonly duration_days: number;
  readonly currency: string;
  readonly status: string;
  readonly branch_applicability: string | null;
  readonly shift_rates_minor?: Record<string, number | string> | null;
  readonly applicable_shift_ids?: unknown;
  readonly shift_selection_mode?: string | null;
  readonly compare_price_minor_text?: string | null;
}

export function normalizePlanShiftIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((x) => String(x ?? '').trim()).filter(Boolean);
}

/** Enforces shift-bound plan compatibility on single-shift subscription renew/upgrade (409 Conflict). */
export function assertSubscriptionPlanShiftEligibility(
  plan: SubscriptionPlanRow,
  shiftId: string | null | undefined,
): void {
  const mode = (plan.shift_selection_mode ?? 'ALL_SHIFTS').trim().toUpperCase();
  const bound = normalizePlanShiftIds(plan.applicable_shift_ids);
  if (bound.length === 0 || mode === 'ALL_SHIFTS') return;
  if (!shiftId) {
    throw new ManagerFinanceSubscriptionsConflictException(
      `Plan "${plan.name}" requires a matching shift to be assigned`,
    );
  }
  if (mode === 'ALL_COMBO' && bound.length > 1) {
    throw new ManagerFinanceSubscriptionsConflictException(
      `Plan "${plan.name}" is a multi-shift combo bundle and cannot be applied to a single shift`,
    );
  }
  if (!bound.includes(shiftId.trim())) {
    throw new ManagerFinanceSubscriptionsConflictException(
      `Plan "${plan.name}" is not applicable to the selected shift`,
    );
  }
}

export interface SubscriptionShiftRow {
  readonly id: string;
  readonly name: string;
  readonly monthly_price_minor_text?: string | null;
  readonly currency?: string | null;
}

export function isPlanApplicableToBranch(branchApplicability: string | null | undefined, branchId: string): boolean {
  const raw = (branchApplicability ?? '').trim();
  if (!raw || raw.toUpperCase() === 'ALL') return true;
  return raw.split(',').map((s) => s.trim().toLowerCase()).includes(branchId.trim().toLowerCase());
}

export async function lockMemberForSubscriptionTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  businessDate: string,
): Promise<LockedSubMemberRow> {
  const rows = (await manager.query(
    `SELECT id, status::text AS status, phone, currency,
            COALESCE(due_fee_minor, 0)::bigint::text AS due_fee_minor_text, seat_id, locker_id
       FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
      FOR UPDATE`,
    [libraryId, branchId, memberId],
  )) as LockedSubMemberRow[];
  const member = rows[0];
  if (!member) throw new ManagerFinanceSubscriptionsNotFoundException('Member not found');
  if ((member.status ?? '').toUpperCase() === 'BLOCKED') {
    throw new ManagerFinanceSubscriptionsConflictException('Blocked member subscription cannot be renewed');
  }
  const digits = (member.phone ?? '').replace(/\D/g, '').slice(-10);
  const blRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries bl
      WHERE bl.library_id = $1::uuid AND bl.status::text = 'BLACKLISTED' AND bl.deleted_at IS NULL
        AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= $5::date)
        AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = $3::uuid)
        AND (bl.member_id = $2::uuid OR ($4::text <> '' AND LENGTH($4::text) >= 7 AND RIGHT(REGEXP_REPLACE(COALESCE(bl.phone, ''), '\\D', '', 'g'), 10) = $4::text))
      LIMIT 1`,
    [libraryId, memberId, branchId, digits, businessDate],
  )) as Array<{ id: string }>;
  if (blRows.length > 0) {
    throw new ManagerFinanceSubscriptionsConflictException('Blacklisted member subscription cannot be renewed');
  }
  return member;
}

export async function releaseMemberResourcesOnCancelTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  cancelledSubId: string,
  businessDate: string,
): Promise<{ memberDeactivated: boolean; releasedSeatId: string | null; releasedLockerId: string | null }> {
  const otherActive = (await manager.query(
    `SELECT id::text AS id FROM public.manager_member_subscriptions
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
        AND id <> $4::uuid AND status = 'ACTIVE'::public.manager_member_subscriptions_status_enum
        AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId, memberId, cancelledSubId],
  )) as Array<{ id: string }>;
  if (otherActive.length > 0) {
    return { memberDeactivated: false, releasedSeatId: null, releasedLockerId: null };
  }
  const mRows = (await manager.query(
    `SELECT seat_id, locker_id, status::text AS status FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL FOR UPDATE`,
    [libraryId, branchId, memberId],
  )) as Array<{ seat_id: string | null; locker_id: string | null; status: string }>;
  const member = mRows[0];
  if (!member) return { memberDeactivated: false, releasedSeatId: null, releasedLockerId: null };

  if (member.seat_id) {
    await manager.query(
      `UPDATE public.admin_seats s
          SET status = 'FREE'::public.admin_seats_status_enum, revision = s.revision + 1, updated_at = NOW()
        WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.id = $3::uuid AND s.deleted_at IS NULL
          AND NOT EXISTS (
            SELECT 1 FROM public.admin_members other
             WHERE other.library_id = $1::uuid AND other.branch_id = $2::uuid AND other.seat_id = $3::uuid
               AND other.id <> $4::uuid AND other.status::text = 'ACTIVE' AND other.deleted_at IS NULL
          )`,
      [libraryId, branchId, member.seat_id, memberId],
    );
    await manager.query(
      `UPDATE public.manager_seat_allocation_history
          SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
              occupied_till = CASE WHEN $4::date >= occupied_from THEN $4::date ELSE NULL END,
              duration_days = CASE WHEN $4::date >= occupied_from THEN GREATEST(0, ($4::date - occupied_from)) ELSE 0 END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
      [libraryId, branchId, memberId, businessDate],
    );
  }
  if (member.locker_id) {
    await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'FREE'::public.admin_lockers_status_enum,
              allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, member.locker_id],
    );
  }
  await manager.query(
    `UPDATE public.admin_members
        SET seat_id = NULL, locker_id = NULL,
            status = CASE WHEN status::text = 'BLOCKED' THEN status ELSE 'EXPIRED'::public.admin_members_status_enum END,
            revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
    [libraryId, branchId, memberId],
  );
  return { memberDeactivated: member.status !== 'BLOCKED', releasedSeatId: member.seat_id, releasedLockerId: member.locker_id };
}

export async function resolvePlanForSubscriptionTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  planId: string | null,
  planName?: string,
  options?: { readonly allowInactive?: boolean },
): Promise<SubscriptionPlanRow> {
  const rows = (planId
    ? await manager.query(
        `SELECT id, name, COALESCE(price_minor, 0)::bigint::text AS price_minor_text,
                COALESCE(duration_days, 30) AS duration_days, currency, status::text AS status, branch_applicability, shift_rates_minor,
                applicable_shift_ids, COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS shift_selection_mode,
                compare_price_minor::bigint::text AS compare_price_minor_text
           FROM public.admin_membership_plans
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, planId],
      )
    : await manager.query(
        `SELECT id, name, COALESCE(price_minor, 0)::bigint::text AS price_minor_text,
                COALESCE(duration_days, 30) AS duration_days, currency, status::text AS status, branch_applicability, shift_rates_minor,
                applicable_shift_ids, COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS shift_selection_mode,
                compare_price_minor::bigint::text AS compare_price_minor_text
           FROM public.admin_membership_plans
          WHERE library_id = $1::uuid AND LOWER(name) = LOWER($2) AND deleted_at IS NULL LIMIT 1`,
        [libraryId, (planName ?? '').trim()],
      )
  ) as SubscriptionPlanRow[];
  const plan = rows[0];
  if (!plan) throw new ManagerFinanceSubscriptionsNotFoundException('Target membership plan not found');
  if (!options?.allowInactive && (plan.status ?? 'ACTIVE').toUpperCase() !== 'ACTIVE') {
    throw new ManagerFinanceSubscriptionsConflictException('Membership plan is inactive');
  }
  if (!options?.allowInactive && !isPlanApplicableToBranch(plan.branch_applicability, branchId)) {
    throw new ManagerFinanceSubscriptionsConflictException('Membership plan is not available for this branch');
  }
  return plan;
}

export async function resolveTargetShiftTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  shiftId: string | undefined,
  shiftName: string,
): Promise<SubscriptionShiftRow> {
  const rows = (shiftId
    ? await manager.query(
        `SELECT id, name, COALESCE(monthly_price_minor, 0)::bigint::text AS monthly_price_minor_text, currency
           FROM public.admin_shifts
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND active = true AND deleted_at IS NULL LIMIT 1`,
        [libraryId, branchId, shiftId],
      )
    : await manager.query(
        `SELECT id, name, COALESCE(monthly_price_minor, 0)::bigint::text AS monthly_price_minor_text, currency
           FROM public.admin_shifts
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND LOWER(name) = LOWER($3) AND active = true AND deleted_at IS NULL LIMIT 1`,
        [libraryId, branchId, shiftName.trim()],
      )
  ) as SubscriptionShiftRow[];
  if (!rows[0]) throw new ManagerFinanceSubscriptionsNotFoundException('Active target shift not found in this branch');
  return rows[0];
}

export async function fetchCurrentShiftTx(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  shiftId: string | null,
): Promise<SubscriptionShiftRow | null> {
  if (!shiftId) return null;
  const rows = (await manager.query(
    `SELECT id, name, COALESCE(monthly_price_minor, 0)::bigint::text AS monthly_price_minor_text, currency
       FROM public.admin_shifts
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, shiftId],
  )) as SubscriptionShiftRow[];
  return rows[0] ?? null;
}

export function computeExpectedRenewalGrossBig(plan: SubscriptionPlanRow, months: number): bigint {
  const priceBig = parseSafeSubMinor(plan.price_minor_text, 'price_minor');
  const durationDays = Math.max(1, Number(plan.duration_days) || 30);
  // Align 365-day annual plans with FE cycleMonths = max(1, round(durationDays / 30)) so 12m matches exact plan price.
  const cycleMonths = BigInt(Math.max(1, Math.round(durationDays / 30)));
  return (priceBig * BigInt(months) + cycleMonths / 2n) / cycleMonths;
}

export function assertSubscriptionCurrencyMatch(memberCurrency: string | null | undefined, planCurrency: string | null | undefined): string {
  const mCurr = (memberCurrency ?? 'INR').trim().toUpperCase();
  const pCurr = (planCurrency ?? 'INR').trim().toUpperCase();
  if (mCurr !== pCurr) {
    throw new ManagerFinanceSubscriptionsConflictException(`Plan currency (${pCurr}) does not match member currency (${mCurr})`);
  }
  return pCurr;
}

export function assertDiscountBound(grossBig: bigint, discountBig: bigint): void {
  if (discountBig < 0n || discountBig > grossBig) {
    throw new ManagerFinanceSubscriptionsValidationException('Discount cannot exceed server plan price');
  }
}

/**
 * Recomputes authoritative server-side proration difference in BigInt minor units for plan upgrades
 * using remaining days between businessDate and endDate (rejects tampered underpayments).
 */
export function computeServerUpgradePayableBig(
  currentPlan: SubscriptionPlanRow,
  targetPlan: SubscriptionPlanRow,
  businessDate: string,
  endDate: string,
): bigint {
  const startMs = Date.parse(`${businessDate.slice(0, 10)}T00:00:00Z`);
  const endMs = Date.parse(`${endDate.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return 0n;
  const remainingDays = BigInt(Math.max(0, Math.round((endMs - startMs) / 86_400_000)));
  if (remainingDays === 0n) return 0n;
  const curDur = BigInt(Math.max(1, Number(currentPlan.duration_days) || 30));
  const tgtDur = BigInt(Math.max(1, Number(targetPlan.duration_days) || 30));
  const curPrice = parseSafeSubMinor(currentPlan.price_minor_text, 'price_minor');
  const tgtPrice = parseSafeSubMinor(targetPlan.price_minor_text, 'price_minor');
  const unusedCredit = (curPrice * remainingDays) / curDur;
  const targetCost = (tgtPrice * remainingDays) / tgtDur;
  return targetCost > unusedCredit ? targetCost - unusedCredit : 0n;
}

function lookupPlanShiftRateBig(plan: SubscriptionPlanRow, shiftName: string): bigint | null {
  const map = plan.shift_rates_minor;
  if (!map || typeof map !== 'object') return null;
  const normalized = shiftName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const [k, v] of Object.entries(map)) {
    if (k.trim().toLowerCase().replace(/[^a-z0-9]/g, '') !== normalized) continue;
    const raw = String(v ?? '').trim();
    if (/^\d+$/.test(raw)) return BigInt(raw);
  }
  return null;
}

/**
 * Recomputes authoritative server-side proration difference for shift-only upgrades
 * using admin_membership_plans.shift_rates_minor first, then admin_shifts.monthly_price_minor.
 */
export function computeServerShiftUpgradePayableBig(
  currentShift: SubscriptionShiftRow | null,
  targetShift: SubscriptionShiftRow,
  plan: SubscriptionPlanRow,
  businessDate: string,
  endDate: string,
): bigint {
  if (currentShift && currentShift.id === targetShift.id) return 0n;
  const startMs = Date.parse(`${businessDate.slice(0, 10)}T00:00:00Z`);
  const endMs = Date.parse(`${endDate.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return 0n;
  const remainingDays = BigInt(Math.max(0, Math.round((endMs - startMs) / 86_400_000)));
  if (remainingDays === 0n) return 0n;
  const planDur = BigInt(Math.max(1, Number(plan.duration_days) || 30));

  const curFromPlan = currentShift ? lookupPlanShiftRateBig(plan, currentShift.name) : null;
  const tgtFromPlan = lookupPlanShiftRateBig(plan, targetShift.name);
  const curMonthly = currentShift?.monthly_price_minor_text ? parseSafeSubMinor(currentShift.monthly_price_minor_text, 'monthly_price_minor') : 0n;
  const tgtMonthly = targetShift.monthly_price_minor_text ? parseSafeSubMinor(targetShift.monthly_price_minor_text, 'monthly_price_minor') : 0n;

  const curRate = curFromPlan ?? curMonthly;
  const curDenom = curFromPlan !== null ? planDur : 30n;
  const tgtRate = tgtFromPlan ?? tgtMonthly;
  const tgtDenom = tgtFromPlan !== null ? planDur : 30n;

  if (tgtRate <= 0n && curRate <= 0n) return 0n;
  const unusedCredit = (curRate * remainingDays) / curDenom;
  const targetCost = (tgtRate * remainingDays) / tgtDenom;
  return targetCost > unusedCredit ? targetCost - unusedCredit : 0n;
}
