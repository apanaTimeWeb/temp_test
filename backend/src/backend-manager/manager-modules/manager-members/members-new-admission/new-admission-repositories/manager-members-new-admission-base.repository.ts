// RESPONSIBILITY: Read-only branch-scoped SQL base repository for options, coupons, and tenant businessDate.
// FLOW: ManagerMembersNewAdmissionRepository -> ManagerMembersNewAdmissionRepositoryBase -> PostgreSQL

import {
  ManagerNewAdmissionNotFoundException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import {
  buildAdmissionOptionsPayload,
  type RawPlanRow,
  type RawShiftRow,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-options.helper.js';
import { computeCouponDiscountMinorBigInt } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerNewAdmissionCouponValidationDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { ManagerNewAdmissionValidateCouponQueryDto } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import type {
  CouponLookupRow,
  ManagerAdmissionActorContext,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

/** [Scope: TENANT_DB] manager-members-new-admission-base.repository implementation. */
export abstract class ManagerMembersNewAdmissionRepositoryBase {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(`SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`, [branchId, libraryId])) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ businessDate?: string }>;
    const raw = rows[0]?.businessDate;
    return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? raw
      : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  }

  async validateCoupon(
    manager: EntityManager,
    libraryId: string,
    query: ManagerNewAdmissionValidateCouponQueryDto,
    forUpdate = false,
    businessDate?: string,
    expected?: { readonly expectedCurrency?: string; readonly expectedCouponId?: string },
  ): Promise<ManagerNewAdmissionCouponValidationDomain> {
    const cleanCode = query.code.trim();
    if (!cleanCode) throw new ManagerNewAdmissionValidationException('Coupon code is required');
    const effDate = businessDate ?? (await this.resolveTenantBusinessDate(manager, libraryId));

    let resolvedBranchName: string | null = null;
    if (query.branchId) {
      const bRows = (await manager.query(
        `SELECT id, name FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId, query.branchId],
      )) as Array<{ id?: string; name: string | null }>;
      if (!bRows[0]) throw new ManagerNewAdmissionNotFoundException('Branch not found');
      resolvedBranchName = bRows[0].name ?? null;
    }

    const couponRows = (await manager.query(
      `SELECT id::text AS id, code, discount_type::text AS discount_type, discount_value, currency,
              used_count, max_uses, valid_from::text AS valid_from, valid_until::text AS valid_until, branch_applicability,
              status::text AS status, (valid_until < $3::date) AS is_expired,
              (valid_from IS NOT NULL AND valid_from > $3::date) AS is_not_yet_valid
         FROM public.admin_coupons
        WHERE library_id = $1::uuid AND UPPER(BTRIM(code)) = UPPER(BTRIM($2)) AND deleted_at IS NULL
        LIMIT 1${forUpdate ? ' FOR UPDATE' : ''}`,
      [libraryId, cleanCode, effDate],
    )) as CouponLookupRow[];

    const coupon = couponRows[0];
    if (!coupon) throw new ManagerNewAdmissionNotFoundException(`Coupon "${cleanCode.toUpperCase()}" was not found`);
    if (expected?.expectedCouponId && coupon.id.toLowerCase() !== expected.expectedCouponId.toLowerCase()) {
      throw new ManagerNewAdmissionValidationException('Coupon ID does not match the supplied coupon code');
    }
    if (coupon.status !== 'ACTIVE') throw new ManagerNewAdmissionValidationException(`Coupon "${coupon.code}" is ${coupon.status.toLowerCase()}`);
    if (coupon.is_not_yet_valid) throw new ManagerNewAdmissionValidationException(`Coupon "${coupon.code}" is not valid until ${coupon.valid_from}`);
    if (coupon.is_expired) throw new ManagerNewAdmissionValidationException(`Coupon "${coupon.code}" expired on ${coupon.valid_until}`);
    if (Number(coupon.used_count) >= Number(coupon.max_uses)) {
      throw new ManagerNewAdmissionValidationException(`Coupon "${coupon.code}" has reached its maximum usage limit`);
    }
    const appRaw = (coupon.branch_applicability ?? '').trim().toLowerCase();
    const isGlobal = !appRaw || appRaw === 'all' || appRaw === 'all branches';
    if (!isGlobal) {
      const tokens = appRaw.split(',').map((s) => s.trim()).filter(Boolean);
      const branchIdLower = query.branchId?.trim().toLowerCase() ?? '';
      const branchNameLower = resolvedBranchName?.trim().toLowerCase() ?? '';
      const matchesBranch = (branchIdLower && tokens.includes(branchIdLower)) || (branchNameLower && tokens.includes(branchNameLower));
      if (!matchesBranch) {
        throw new ManagerNewAdmissionValidationException(`Coupon "${coupon.code}" is only valid for ${coupon.branch_applicability}`);
      }
    }
    const discountType = coupon.discount_type === 'PERCENT' ? 'PERCENT' : 'FLAT';
    const discountValue = Number(coupon.discount_value);
    const couponCurrency = (coupon.currency || 'INR').toUpperCase();
    if (expected?.expectedCurrency && couponCurrency !== expected.expectedCurrency.toUpperCase()) {
      throw new ManagerNewAdmissionValidationException(`Coupon currency (${couponCurrency}) does not match plan currency (${expected.expectedCurrency.toUpperCase()})`);
    }
    const discountMinor = computeCouponDiscountMinorBigInt(discountType, discountValue, Number(query.amountMinor ?? 0), couponCurrency);
    return { couponId: coupon.id, code: coupon.code, discountType, discountValue, discountMinor, currency: couponCurrency, branchApplicability: coupon.branch_applicability, validUntil: coupon.valid_until };
  }

  async getAdmissionOptions(manager: EntityManager, libraryId: string, branchId: string): Promise<ManagerNewAdmissionOptionsDomain> {
    if (!(await this.branchBelongsToLibrary(manager, libraryId, branchId))) {
      throw new ManagerNewAdmissionNotFoundException('Branch not found');
    }
    const plansRaw = (await manager.query(
      `SELECT id, price_minor::bigint::text AS "priceMinor", duration_days AS "durationDays",
              COALESCE(duration_label, '') AS "durationLabel", name,
              shift_rates_minor AS "shiftRatesMinor",
              applicable_shift_ids AS "applicableShiftIds",
              shift_selection_mode AS "shiftSelectionMode",
              compare_price_minor::bigint::text AS "comparePriceMinor"
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'ACTIVE'::public.admin_membership_plans_status_enum
          AND (NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
            OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
            OR LOWER(BTRIM(branch_applicability)) = LOWER($2::text)
            OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $2::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), ''))
        ORDER BY price_minor ASC, id ASC LIMIT 200`,
      [libraryId, branchId],
    )) as RawPlanRow[];
    const shiftsRaw = (await manager.query(
      `SELECT id, name, start_time AS "startTime", end_time AS "endTime", capacity,
              COALESCE(monthly_price_minor, 0)::bigint::text AS "monthlyPriceMinor"
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND active = true
        ORDER BY start_time ASC, id ASC LIMIT 200`,
      [libraryId, branchId],
    )) as RawShiftRow[];
    const availableSeats = (await manager.query(
      `SELECT s.id, s.seat_code AS "seatCode", s.zone_label AS "zoneLabel", s.shift_id AS "shiftId",
              COALESCE((
                SELECT array_agg(DISTINCT occ.sid)
                  FROM (
                    SELECT m.shift_id::text AS sid
                      FROM public.admin_members m
                     WHERE m.library_id = s.library_id AND m.branch_id = s.branch_id
                       AND m.seat_id = s.id AND m.deleted_at IS NULL
                       AND m.status = 'ACTIVE'::public.admin_members_status_enum
                       AND m.shift_id IS NOT NULL
                    UNION
                    SELECT unnest(COALESCE(m.additional_shift_ids, ARRAY[]::uuid[]))::text AS sid
                      FROM public.admin_members m
                     WHERE m.library_id = s.library_id AND m.branch_id = s.branch_id
                       AND m.seat_id = s.id AND m.deleted_at IS NULL
                       AND m.status = 'ACTIVE'::public.admin_members_status_enum
                  ) occ
                 WHERE occ.sid IS NOT NULL
              ), ARRAY[]::text[]) AS "occupiedShiftIds"
         FROM public.admin_seats s
        WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.deleted_at IS NULL
          AND s.status NOT IN ('MAINTENANCE'::public.admin_seats_status_enum, 'BROKEN'::public.admin_seats_status_enum)
        ORDER BY
          CASE WHEN s.seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(s.seat_code, '[0-9]+$', '') ELSE s.seat_code END ASC,
          CASE WHEN s.seat_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(s.seat_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST,
          s.seat_code ASC, s.id ASC LIMIT 1000`,
      [libraryId, branchId],
    )) as ManagerNewAdmissionOptionsDomain['availableSeats'];
    const availableLockers = (await manager.query(
      `SELECT l.id, l.locker_code AS "lockerCode", l.key_number AS "keyNumber",
              l.monthly_rent_minor::bigint::text AS "monthlyRentMinor"
         FROM public.admin_lockers l
        WHERE l.library_id = $1::uuid AND l.branch_id = $2::uuid AND l.deleted_at IS NULL AND l.status = 'FREE'::public.admin_lockers_status_enum
        ORDER BY
          CASE WHEN l.locker_code ~ '[0-9]+$' THEN REGEXP_REPLACE(l.locker_code, '[0-9]+$', '') ELSE l.locker_code END ASC,
          CASE WHEN l.locker_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(l.locker_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST,
          l.locker_code ASC, l.id ASC LIMIT 1000`,
      [libraryId, branchId],
    )) as ManagerNewAdmissionOptionsDomain['availableLockers'];
    const referrers = (await manager.query(`SELECT id, member_code AS "memberCode", name FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'ACTIVE'::public.admin_members_status_enum ORDER BY name ASC, id ASC LIMIT 200`, [libraryId, branchId])) as ManagerNewAdmissionOptionsDomain['referrers'];
    const policyRaw = (await manager.query(`SELECT monthly_rent_minor::bigint::text AS "monthlyRentMinor", security_deposit_minor::bigint::text AS "securityDepositMinor" FROM public.admin_locker_policies WHERE library_id = $1::uuid AND (branch_id = $2::uuid OR branch_id IS NULL) AND deleted_at IS NULL ORDER BY CASE WHEN branch_id = $2::uuid THEN 0 ELSE 1 END ASC, id ASC LIMIT 1`, [libraryId, branchId])) as Array<{ monthlyRentMinor: string; securityDepositMinor: string }>;
    const ruleRows = (await manager.query(`SELECT config FROM public.admin_library_pricing_rules WHERE library_id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [libraryId])) as Array<{ config: Record<string, unknown> | null }>;
    return buildAdmissionOptionsPayload({ plansRaw, shiftsRaw, availableSeats, availableLockers, referrers, policyRaw, rawCfg: ruleRows[0]?.config ?? null });
  }

  async getBranchContext(manager: EntityManager, libraryId: string, actor: ManagerAdmissionActorContext = {}): Promise<{ branchId: string | null; branchName: string | null }> {
    if (actor.actorBranchId) {
      const rows = (await manager.query(`SELECT id AS "branchId", name AS "branchName" FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`, [libraryId, actor.actorBranchId])) as Array<{ branchId: string; branchName: string | null }>;
      if (!rows[0]) throw new ManagerNewAdmissionNotFoundException('Branch not found');
      return { branchId: rows[0].branchId, branchName: rows[0].branchName ?? null };
    }
    const settingsRows = (await manager.query(`SELECT s.branch_id AS "branchId", b.name AS "branchName" FROM public.admin_branch_settings s LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL ORDER BY s.created_at ASC, s.branch_id ASC LIMIT 1`, [libraryId])) as Array<{ branchId: string; branchName: string | null }>;
    if (settingsRows[0]?.branchId) return { branchId: settingsRows[0].branchId, branchName: settingsRows[0].branchName ?? null };
    const branchRows = (await manager.query(`SELECT id AS "branchId", name AS "branchName" FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`, [libraryId])) as Array<{ branchId: string; branchName: string | null }>;
    return { branchId: branchRows[0]?.branchId ?? null, branchName: branchRows[0]?.branchName ?? null };
  }
}
