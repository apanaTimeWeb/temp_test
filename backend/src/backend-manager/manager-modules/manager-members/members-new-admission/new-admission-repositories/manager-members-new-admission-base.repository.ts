// RESPONSIBILITY: Transactional SQL repository for manager new member admission, options lookup, and seat/locker/subscription/payment creation.
// FLOW: ManagerMembersNewAdmissionRepository -> ManagerMembersNewAdmissionRepositoryBase -> PostgreSQL (admin_membership_plans, admin_shifts, admin_seats, admin_lockers)

import {
  ManagerNewAdmissionNotFoundException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerNewAdmissionCouponValidationDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { ManagerNewAdmissionValidateCouponQueryDto } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';

/**
 * [Scope: TENANT_DB] manager-members-new-admission-base.repository implementation.
 */
export abstract class ManagerMembersNewAdmissionRepositoryBase {
  async validateCoupon(
    manager: EntityManager,
    libraryId: string,
    query: ManagerNewAdmissionValidateCouponQueryDto,
    forUpdate = false,
  ): Promise<ManagerNewAdmissionCouponValidationDomain> {
    const cleanCode = query.code.trim();
    if (!cleanCode) {
      throw new ManagerNewAdmissionValidationException('Coupon code is required');
    }

    let resolvedBranchName: string | null = null;
    if (query.branchId) {
      const bRows = (await manager.query(
        `SELECT name
           FROM public.branches
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
          LIMIT 1`,
        [libraryId, query.branchId],
      )) as Array<{ name: string | null }>;
      resolvedBranchName = bRows[0]?.name ?? null;
    }

    const lockClause = forUpdate ? 'FOR UPDATE' : '';
    const couponRows = (await manager.query(
      `SELECT id::text AS id, code, discount_type, discount_value, currency,
              used_count, max_uses, valid_until::text AS valid_until,
              branch_applicability, status,
              (valid_until < CURRENT_DATE) AS is_expired
         FROM public.admin_coupons
        WHERE library_id = $1::uuid
          AND UPPER(BTRIM(code)) = UPPER(BTRIM($2))
          AND deleted_at IS NULL
        LIMIT 1
        ${lockClause}`,
      [libraryId, cleanCode],
    )) as Array<{
      id: string;
      code: string;
      discount_type: 'FLAT' | 'PERCENT';
      discount_value: number;
      currency: string;
      used_count: number;
      max_uses: number;
      valid_until: string;
      branch_applicability: string | null;
      status: string;
      is_expired: boolean;
    }>;

    const coupon = couponRows[0];
    if (!coupon) {
      throw new ManagerNewAdmissionNotFoundException(`Coupon "${cleanCode.toUpperCase()}" was not found`);
    }
    if (coupon.status !== 'ACTIVE') {
      throw new ManagerNewAdmissionValidationException(`Coupon "${coupon.code}" is ${coupon.status.toLowerCase()}`);
    }
    if (coupon.is_expired) {
      throw new ManagerNewAdmissionValidationException(`Coupon "${coupon.code}" expired on ${coupon.valid_until}`);
    }
    if (Number(coupon.used_count) >= Number(coupon.max_uses)) {
      throw new ManagerNewAdmissionValidationException(`Coupon "${coupon.code}" has reached its maximum usage limit`);
    }

    const appRaw = (coupon.branch_applicability ?? '').trim().toLowerCase();
    const isGlobal = !appRaw || appRaw === 'all' || appRaw === 'all branches';
    if (!isGlobal && resolvedBranchName) {
      const branchLower = resolvedBranchName.trim().toLowerCase();
      const targets = appRaw.split(',').map((s) => s.trim()).filter(Boolean);
      if (!targets.includes(branchLower)) {
        throw new ManagerNewAdmissionValidationException(
          `Coupon "${coupon.code}" is only valid for ${coupon.branch_applicability}`,
        );
      }
    }

    const discountType = coupon.discount_type === 'PERCENT' ? 'PERCENT' : 'FLAT';
    const discountValue = Number(coupon.discount_value);
    const amountMinor = Number(query.amountMinor ?? 0);
    const rawDiscountMinor =
      discountType === 'FLAT'
        ? discountValue * 100
        : Math.round((Math.max(0, amountMinor) * discountValue) / 100);
    const discountMinor = amountMinor > 0 ? Math.min(amountMinor, rawDiscountMinor) : rawDiscountMinor;

    return {
      couponId: coupon.id,
      code: coupon.code,
      discountType,
      discountValue,
      discountMinor,
      currency: coupon.currency || 'INR',
      branchApplicability: coupon.branch_applicability,
      validUntil: coupon.valid_until,
    };
  }

  async getAdmissionOptions(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
  ): Promise<ManagerNewAdmissionOptionsDomain> {
    const plans = (await manager.query(
      `SELECT id, price_minor::int AS "priceMinor", duration_days AS "durationDays",
              COALESCE(duration_label, '') AS "durationLabel", name
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'ACTIVE'
        ORDER BY price_minor ASC
        LIMIT 100`,
      [libraryId],
    )) as Array<{ id: string; name: string; priceMinor: number; durationDays: number; durationLabel: string }>;

    const shifts = (await manager.query(
      `SELECT id, name, start_time AS "startTime", end_time AS "endTime", capacity,
              COALESCE(monthly_price_minor, 0)::int AS "monthlyPriceMinor"
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND active = true
        ORDER BY start_time ASC
        LIMIT 100`,
      [libraryId, branchId],
    )) as Array<{ id: string; name: string; startTime: string; endTime: string; capacity: number; monthlyPriceMinor: number }>;

    const availableSeats = (await manager.query(
      `SELECT id, seat_code AS "seatCode", zone_label AS "zoneLabel", shift_id AS "shiftId"
         FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'FREE'
        ORDER BY seat_code ASC
        LIMIT 500`,
      [libraryId, branchId],
    )) as Array<{ id: string; seatCode: string; zoneLabel: string | null; shiftId: string | null }>;

    const availableLockers = (await manager.query(
      `SELECT id, locker_code AS "lockerCode", key_number AS "keyNumber"
         FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'FREE'
        ORDER BY locker_code ASC
        LIMIT 500`,
      [libraryId, branchId],
    )) as Array<{ id: string; lockerCode: string; keyNumber: string | null }>;

    const referrers = (await manager.query(
      `SELECT id, member_code AS "memberCode", name
         FROM public.admin_members
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'ACTIVE'
        ORDER BY name ASC
        LIMIT 100`,
      [libraryId, branchId],
    )) as Array<{ id: string; memberCode: string; name: string }>;

    const policyRows = (await manager.query(
      `SELECT monthly_rent_minor::int AS "monthlyRentMinor",
              security_deposit_minor::int AS "securityDepositMinor"
         FROM public.admin_locker_policies
        WHERE library_id = $1::uuid AND (branch_id = $2::uuid OR branch_id IS NULL) AND deleted_at IS NULL
        ORDER BY CASE WHEN branch_id = $2::uuid THEN 0 ELSE 1 END ASC
        LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ monthlyRentMinor: number; securityDepositMinor: number }>;

    const ruleRows = (await manager.query(
      `SELECT config
         FROM public.admin_library_pricing_rules
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId],
    )) as Array<{ config: Record<string, unknown> | null }>;

    const rawCfg = ruleRows[0]?.config ?? null;
    const rawTiers = Array.isArray(rawCfg?.durationTiers) ? rawCfg.durationTiers : [];
    const pricingRules = rawCfg
      ? {
          multiShiftDiscountPercent: Math.min(100, Math.max(0, Number(rawCfg.multiShiftDiscountPercent) || 0)),
          durationTiers: rawTiers
            .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
            .map((t) => ({
              id: String(t.id ?? ''),
              name: String(t.name ?? ''),
              months: Math.max(1, Math.round(Number(t.months) || 1)),
              discountPercent: Math.min(100, Math.max(0, Number(t.discountPercent) || 0)),
            })),
          reservedSeatMonthlyFee: Math.max(0, Number(rawCfg.reservedSeatMonthlyFee) || 0),
          defaultRegistrationFee: Math.max(0, Number(rawCfg.defaultRegistrationFee) || 0),
          defaultSecurityDeposit: Math.max(0, Number(rawCfg.defaultSecurityDeposit) || 0),
          lockerMonthlyFee: Math.max(0, Number(rawCfg.lockerMonthlyFee) || 0),
        }
      : null;

    return {
      plans,
      shifts,
      availableSeats,
      availableLockers,
      referrers,
      lockerPolicy: policyRows[0] ?? null,
      pricingRules,
    };
  }

  async getBranchContext(
    manager: EntityManager,
    libraryId: string,
  ): Promise<{ branchId: string | null; branchName: string | null }> {
    const settingsRows = (await manager.query(
      `SELECT s.branch_id AS "branchId", b.name AS "branchName"
         FROM public.admin_branch_settings s
         LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
        WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
        ORDER BY s.created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string; branchName: string | null }>;
    if (settingsRows[0]?.branchId) {
      return { branchId: settingsRows[0].branchId, branchName: settingsRows[0].branchName ?? null };
    }
    const branchRows = (await manager.query(
      `SELECT id AS "branchId", name AS "branchName"
         FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string; branchName: string | null }>;
    return { branchId: branchRows[0]?.branchId ?? null, branchName: branchRows[0]?.branchName ?? null };
  }
}
