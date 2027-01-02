// RESPONSIBILITY: Transactional admission lock checks (blacklist, duplicate phone, plan/shift/seat/locker/enquiry) & authoritative bill calculation.
// FLOW: ManagerMembersNewAdmissionRepository.admitMember -> manager-members-new-admission-lock.helper.ts -> PostgreSQL

import {
  ManagerNewAdmissionConflictException,
  ManagerNewAdmissionForbiddenException,
  ManagerNewAdmissionNotFoundException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import { SQL_CHECK_ENQUIRY, SQL_CHECK_SHIFT, SQL_QUERY_1, SQL_QUERY_2 } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-sql.constants.js';
import { parseRupeeToMinorBigInt } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-money.helper.js';

import type { EntityManager } from 'typeorm';
import type { CreateManagerNewAdmissionDto } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import type {
  LockerLookupRow,
  PlanLookupRow,
  SeatLookupRow,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-rows.types.js';

export interface LockedAdmissionContext {
  readonly plan: PlanLookupRow | null;
  readonly seat: SeatLookupRow;
  readonly shiftName: string | null;
  readonly primaryShiftMonthlyMinor: bigint;
  readonly extraShiftMonthlyMinor: bigint;
  readonly shiftCount: number;
  readonly extraIds: string[];
  readonly lockerMonthlyRentMinor: bigint | null;
}

/** True only when seat code or zone explicitly designates a reserved/private cabin desk. */
export function isReservedCabinSeat(seatCode?: string | null, zoneLabel?: string | null): boolean {
  return /\b(cabin|reserved|private)\b/i.test(`${seatCode ?? ''} ${zoneLabel ?? ''}`);
}

export async function lockAndValidateAdmission(
  manager: EntityManager,
  libraryId: string,
  dto: CreateManagerNewAdmissionDto,
  branchExists: boolean,
): Promise<LockedAdmissionContext> {
  if (!branchExists) throw new ManagerNewAdmissionNotFoundException('Branch not found');
  const phonesToCheck = [String(dto.phone ?? ''), String(dto.parentPhone ?? '')]
    .map((p) => p.replace(/\D/g, '').slice(-10))
    .filter((p) => p.length >= 7);
  if (phonesToCheck.length > 0) {
    const uniquePhones = Array.from(new Set(phonesToCheck));
    const banRows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_blacklist_entries
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'BLACKLISTED'
          AND (ban_valid_until IS NULL OR ban_valid_until >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
          AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
          AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = ANY($3::text[])
        LIMIT 1`,
      [libraryId, dto.branchId, uniquePhones],
    )) as Array<{ id: string }>;
    if (banRows[0]) throw new ManagerNewAdmissionConflictException('Applicant or guardian phone is currently blacklisted');
  }
  const primaryPhoneDigits = String(dto.phone ?? '').replace(/\D/g, '').slice(-10);
  if (primaryPhoneDigits.length >= 7) {
    const dupRows = (await manager.query(
      `SELECT id::text AS id, status::text AS status FROM public.admin_members
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('ACTIVE', 'SUSPENDED')
          AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $2
        LIMIT 1`,
      [libraryId, primaryPhoneDigits],
    )) as Array<{ id: string; status?: string }>;
    if (dupRows[0]) {
      throw new ManagerNewAdmissionConflictException(
        dupRows[0].status === 'SUSPENDED'
          ? 'A suspended member with this phone number already exists. Resolve pending dues or restore that account instead of creating a duplicate.'
          : 'An active member with this phone number already exists',
      );
    }
  }
  let plan: PlanLookupRow | null = null;
  if (dto.planId) {
    const planRows = (await manager.query(
      `SELECT id, price_minor::text, duration_days, currency, shift_rates_minor,
              applicable_shift_ids, shift_selection_mode, compare_price_minor::text
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND id = $2::uuid AND status = 'ACTIVE'::public.admin_membership_plans_status_enum AND deleted_at IS NULL
          AND (NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
            OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
            OR LOWER(BTRIM(branch_applicability)) = LOWER($3::text)
            OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $3::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), ''))
        LIMIT 1 FOR UPDATE`,
      [libraryId, dto.planId, dto.branchId],
    )) as PlanLookupRow[];
    plan = planRows[0] ?? null;
    if (!plan) throw new ManagerNewAdmissionNotFoundException('Active membership plan not found');
  }
  const shiftRows = (await manager.query(SQL_CHECK_SHIFT, [libraryId, dto.branchId, dto.shiftId])) as Array<{ id: string; name?: string; start_time?: string; end_time?: string; monthly_price_minor?: string }>;
  if (!shiftRows[0]) throw new ManagerNewAdmissionNotFoundException('Active shift not found in branch');
  const extraIds = Array.from(new Set((dto.additionalShiftIds ?? []).filter((id) => id !== dto.shiftId)));
  const isFullDayName = (name?: string | null) => /\bfull[\s_-]*day\b/i.test(String(name ?? ''));
  let extraShiftMonthlyMinor = 0n;
  const selectedShiftNames: string[] = [String(shiftRows[0].name ?? '')];
  const selectedShiftWindows: Array<{ start?: string; end?: string }> = [{ start: shiftRows[0].start_time, end: shiftRows[0].end_time }];
  for (const sId of extraIds) {
    const eRows = (await manager.query(SQL_CHECK_SHIFT, [libraryId, dto.branchId, sId])) as Array<{ id: string; name?: string; start_time?: string; end_time?: string; monthly_price_minor?: string }>;
    if (!eRows[0]) throw new ManagerNewAdmissionNotFoundException('Additional shift not found in branch');
    selectedShiftNames.push(String(eRows[0].name ?? ''));
    selectedShiftWindows.push({ start: eRows[0].start_time, end: eRows[0].end_time });
    extraShiftMonthlyMinor += BigInt(eRows[0].monthly_price_minor ?? '0');
  }
  if (extraIds.length > 0 && selectedShiftNames.some((n) => isFullDayName(n))) {
    throw new ManagerNewAdmissionValidationException('Full Day shift already covers all daily shifts and cannot be combined with other shifts.');
  }
  if (plan) {
    const boundIds = Array.isArray(plan.applicable_shift_ids)
      ? Array.from(new Set(plan.applicable_shift_ids.map((id) => String(id).trim().toLowerCase()).filter(Boolean)))
      : [];
    const mode = String(plan.shift_selection_mode ?? 'ALL_SHIFTS').toUpperCase();
    if (boundIds.length > 0 && mode !== 'ALL_SHIFTS') {
      const selectedIds = Array.from(new Set([dto.shiftId, ...extraIds].map((id) => id.trim().toLowerCase())));
      const allSelectedAllowed = selectedIds.every((id) => boundIds.includes(id));
      if (!allSelectedAllowed) {
        throw new ManagerNewAdmissionValidationException('Selected shifts are not eligible for this membership plan.');
      }
      if (boundIds.length === 1 && selectedIds.length !== 1) {
        throw new ManagerNewAdmissionValidationException('This plan applies strictly to its bound shift.');
      }
      if (mode === 'ANY_ONE' && selectedIds.length !== 1) {
        throw new ManagerNewAdmissionValidationException('This plan allows selecting only one eligible shift.');
      }
      if (mode === 'ALL_COMBO' && (selectedIds.length !== boundIds.length || !boundIds.every((id) => selectedIds.includes(id)))) {
        throw new ManagerNewAdmissionValidationException('This combo plan requires all bundled shifts to be selected.');
      }
    }
  }
  const seatRows = (await manager.query(SQL_QUERY_1, [libraryId, dto.branchId, dto.seatId])) as SeatLookupRow[];
  const seat = seatRows[0];
  if (!seat) throw new ManagerNewAdmissionNotFoundException('Seat not found in branch');
  if (seat.status === 'MAINTENANCE' || seat.status === 'BROKEN') {
    throw new ManagerNewAdmissionConflictException('Selected seat is under maintenance or unavailable');
  }
  const requestedShiftIds = Array.from(new Set([dto.shiftId, ...extraIds]));
  const hasFullDaySelected = selectedShiftNames.some((n) => isFullDayName(n));
  const seatOccupants = (await manager.query(
    `SELECT m.id, m.shift_id::text AS shift_id, COALESCE(m.additional_shift_ids, ARRAY[]::uuid[])::text[] AS extra_ids,
            sh.name AS shift_name, sh.start_time AS occ_start_time, sh.end_time AS occ_end_time
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.seat_id = $3::uuid
        AND m.deleted_at IS NULL AND m.status = 'ACTIVE'::public.admin_members_status_enum`,
    [libraryId, dto.branchId, dto.seatId],
  )) as Array<{ id: string; shift_id: string | null; extra_ids: string[] | null; shift_name: string | null; occ_start_time?: string | null; occ_end_time?: string | null }>;
  const toRanges = (s?: string | null, e?: string | null): Array<[number, number]> => {
    if (!s || !e || !s.includes(':') || !e.includes(':')) return [];
    const [sh = 0, sm = 0] = s.split(':').map(Number);
    const [eh = 0, em = 0] = e.split(':').map(Number);
    const smTotal = sh * 60 + sm;
    const emTotal = eh * 60 + em;
    return emTotal > smTotal ? [[smTotal, emTotal]] : [[smTotal, 1440], [0, emTotal]];
  };
  const windowsOverlap = (w1: { start?: string | null; end?: string | null }, w2: { start?: string | null; end?: string | null }) => {
    const r1 = toRanges(w1.start, w1.end);
    const r2 = toRanges(w2.start, w2.end);
    return r1.some(([a1, b1]) => r2.some(([a2, b2]) => a1 < b2 && a2 < b1));
  };
  for (let i = 0; i < selectedShiftWindows.length; i += 1) {
    for (let j = i + 1; j < selectedShiftWindows.length; j += 1) {
      if (windowsOverlap(selectedShiftWindows[i]!, selectedShiftWindows[j]!)) {
        throw new ManagerNewAdmissionValidationException('Selected shifts have overlapping time windows.');
      }
    }
  }
  const allOccShiftIds = Array.from(
    new Set(seatOccupants.flatMap((o) => [o.shift_id, ...(o.extra_ids ?? [])]).filter((x): x is string => Boolean(x))),
  );
  const occShiftMetaRows = allOccShiftIds.length > 0
    ? ((await manager.query(
        `SELECT id::text AS id, name, start_time, end_time FROM public.admin_shifts
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = ANY($3::uuid[]) AND deleted_at IS NULL`,
        [libraryId, dto.branchId, allOccShiftIds],
      )) as Array<{ id: string; name?: string | null; start_time?: string | null; end_time?: string | null }>)
    : [];
  const occShiftMetaMap = new Map(occShiftMetaRows.map((s) => [s.id.toLowerCase(), s]));
  for (const occ of seatOccupants) {
    const occShiftIds = new Set([occ.shift_id, ...(occ.extra_ids ?? [])].filter(Boolean) as string[]);
    const occIsFullDay = isFullDayName(occ.shift_name) || Array.from(occShiftIds).some((sid) => isFullDayName(occShiftMetaMap.get(sid.toLowerCase())?.name));
    const occWindows: Array<{ start?: string | null; end?: string | null }> = Array.from(occShiftIds).map((sid) => {
      const m = occShiftMetaMap.get(sid.toLowerCase());
      return {
        start: m?.start_time ?? (sid === occ.shift_id ? occ.occ_start_time : null),
        end: m?.end_time ?? (sid === occ.shift_id ? occ.occ_end_time : null),
      };
    });
    const timeOverlaps = selectedShiftWindows.some((w) => occWindows.some((ow) => windowsOverlap(w, ow)));
    if (hasFullDaySelected || occIsFullDay || requestedShiftIds.some((id) => occShiftIds.has(id)) || timeOverlaps) {
      throw new ManagerNewAdmissionConflictException('Selected seat is already occupied for the chosen shift');
    }
  }
  let lockerMonthlyRentMinor: bigint | null = null;
  if (dto.lockerId) {
    const lockerRows = (await manager.query(SQL_QUERY_2, [libraryId, dto.branchId, dto.lockerId])) as LockerLookupRow[];
    if (!lockerRows[0]) throw new ManagerNewAdmissionNotFoundException('Locker not found in branch');
    if (lockerRows[0].status !== 'FREE') throw new ManagerNewAdmissionConflictException('Selected locker is already allotted or unavailable');
    if (lockerRows[0].monthly_rent_minor !== undefined && lockerRows[0].monthly_rent_minor !== null && /^\d+$/.test(String(lockerRows[0].monthly_rent_minor))) {
      lockerMonthlyRentMinor = BigInt(lockerRows[0].monthly_rent_minor);
    }
  }
  if (dto.enquiryId) {
    const enqRows = (await manager.query(SQL_CHECK_ENQUIRY, [libraryId, dto.enquiryId])) as Array<{ id: string; branch_id: string; status?: string }>;
    if (!enqRows[0]) throw new ManagerNewAdmissionNotFoundException('Enquiry not found');
    if (enqRows[0].branch_id !== dto.branchId) throw new ManagerNewAdmissionForbiddenException('Enquiry belongs to another branch');
    if (enqRows[0].status === 'CONVERTED') throw new ManagerNewAdmissionConflictException('Enquiry has already been converted to a member');
  }
  return {
    plan, seat, shiftName: shiftRows[0].name ?? null,
    primaryShiftMonthlyMinor: BigInt(shiftRows[0].monthly_price_minor ?? '0'),
    extraShiftMonthlyMinor, shiftCount: 1 + extraIds.length, extraIds,
    lockerMonthlyRentMinor,
  };
}

export async function computeAuthoritativeGrossMinor(
  manager: EntityManager, libraryId: string, branchId: string, durationDays: number,
  effectivePlanPriceMinor: string | number | null | undefined,
  primaryShiftMonthlyMinor: bigint, extraShiftMonthlyMinor: bigint, shiftCount: number,
  hasLocker: boolean, hasReservedCabinSeat: boolean, registrationFeeMinor: number,
  waiveRegistrationFee = false,
  isShiftBoundPlan = false,
  lockerMonthlyRentMinor: bigint | null = null,
): Promise<bigint> {
  const safeDays = BigInt(Math.max(1, Math.trunc(durationDays || 30)));
  const isWholeMonths = Number(safeDays) >= 30 && Number(safeDays) % 30 === 0;
  const wholeMonths = isWholeMonths ? Number(safeDays) / 30 : 0;
  const proRate = (monthlyMinor: bigint): bigint => (monthlyMinor * safeDays + 15n) / 30n;
  const ruleRows = (await manager.query(
    `SELECT config FROM public.admin_library_pricing_rules WHERE library_id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId],
  )) as Array<{ config: Record<string, unknown> | null }>;
  const cfg = ruleRows[0]?.config ?? null;
  const rawPlan = effectivePlanPriceMinor !== null && effectivePlanPriceMinor !== undefined && /^\d+$/.test(String(effectivePlanPriceMinor))
    ? BigInt(effectivePlanPriceMinor)
    : 0n;
  const totalShiftMonthly = primaryShiftMonthlyMinor + extraShiftMonthlyMinor;
  const multiPct = shiftCount >= 2 ? Math.min(100, Math.max(0, Math.round(Number(cfg?.multiShiftDiscountPercent) || 0))) : 0;
  let baseMinor: bigint;
  let tierPct = 0;
  if (rawPlan > 0n) {
    if (isShiftBoundPlan) {
      // Shift-bound plans cover their bound shift(s) at one flat authoritative offer price (no extra-shift double charge).
      baseMinor = rawPlan;
    } else {
      const extraTotal = proRate(extraShiftMonthlyMinor);
      const extraComboDisc = multiPct > 0 ? (extraTotal * BigInt(multiPct) + 50n) / 100n : 0n;
      baseMinor = rawPlan + extraTotal - extraComboDisc;
    }
  } else if (totalShiftMonthly > 0n) {
    const shiftTotal = proRate(totalShiftMonthly);
    baseMinor = shiftTotal - (multiPct > 0 ? (shiftTotal * BigInt(multiPct) + 50n) / 100n : 0n);
    const tiers = Array.isArray(cfg?.durationTiers) ? cfg.durationTiers : [];
    const tier = isWholeMonths
      ? tiers.find((t) => Boolean(t && typeof t === 'object' && Math.max(1, Math.round(Number((t as Record<string, unknown>).months) || 1)) === wholeMonths))
      : undefined;
    tierPct = tier ? Math.min(100, Math.max(0, Math.round(Number((tier as Record<string, unknown>).discountPercent) || 0))) : 0;
  } else {
    baseMinor = 0n;
  }
  let lockerMinor = 0n;
  if (hasLocker) {
    if (lockerMonthlyRentMinor !== null) {
      lockerMinor = proRate(lockerMonthlyRentMinor >= 0n ? lockerMonthlyRentMinor : 0n);
    } else {
      const polRows = (await manager.query(
        `SELECT monthly_rent_minor::bigint::text AS rent FROM public.admin_locker_policies
          WHERE library_id = $1::uuid AND (branch_id = $2::uuid OR branch_id IS NULL) AND deleted_at IS NULL
          ORDER BY CASE WHEN branch_id = $2::uuid THEN 0 ELSE 1 END ASC, id ASC LIMIT 1`,
        [libraryId, branchId],
      )) as Array<{ rent?: string }>;
      const hasPolicy = polRows[0]?.rent !== undefined && polRows[0]?.rent !== null;
      const effRent = hasPolicy ? BigInt(polRows[0].rent as string) : parseRupeeToMinorBigInt(cfg?.lockerMonthlyFee);
      lockerMinor = proRate(effRent >= 0n ? effRent : 0n);
    }
  }
  const seatSurchargeMinor = hasReservedCabinSeat ? proRate(parseRupeeToMinorBigInt(cfg?.reservedSeatMonthlyFee)) : 0n;
  const netBeforeTenureMinor = baseMinor + lockerMinor + seatSurchargeMinor;
  const tenureDiscountMinor = tierPct > 0 ? ((netBeforeTenureMinor * BigInt(tierPct) + 5000n) / 10000n) * 100n : 0n;
  const submittedRegMinor = BigInt(Math.max(0, Math.trunc(registrationFeeMinor)));
  const defaultRegMinor = parseRupeeToMinorBigInt(cfg?.defaultRegistrationFee);
  if (defaultRegMinor > 0n && submittedRegMinor < defaultRegMinor && !waiveRegistrationFee) {
    throw new ManagerNewAdmissionValidationException(
      'Registration fee cannot be lower than the configured library default without an explicit waiver.',
    );
  }
  return netBeforeTenureMinor - tenureDiscountMinor + submittedRegMinor;
}
