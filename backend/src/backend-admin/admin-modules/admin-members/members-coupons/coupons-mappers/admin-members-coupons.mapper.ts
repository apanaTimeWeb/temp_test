// RESPONSIBILITY: Pure mapper and date/LIKE helpers for admin_coupons (Rule 89).
// FLOW: repositories -> admin-members-coupons.mapper.ts -> domain output

import { Injectable } from '@nestjs/common';

import { ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE, COUPON_ISO_DATE_RE } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';

import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';
import type { CouponSqlRow } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-types/admin-members-coupons.types.js';

export type AdminCouponDbRow = CouponSqlRow;

export function formatCouponDateOnly(val: Date | string | null | undefined): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return '';
    return `${String(val.getUTCFullYear()).padStart(4, '0')}-${String(val.getUTCMonth() + 1).padStart(2, '0')}-${String(val.getUTCDate()).padStart(2, '0')}`;
  }
  const trimmed = String(val).trim();
  return trimmed ? trimmed.slice(0, 10) : '';
}

export function isValidCouponCalendarDate(raw: string): boolean {
  if (!COUPON_ISO_DATE_RE.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function escapeCouponLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

export function mapCouponRow(row: CouponSqlRow): AdminMembersCouponDomain {
  const usedCount = Number(row.used_count);
  const maxUses = Number(row.max_uses);
  const validFrom = row.valid_from ? formatCouponDateOnly(row.valid_from) || null : null;
  const validUntil = formatCouponDateOnly(row.valid_until);
  const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE }).format(new Date());
  const effectiveStatus = row.status === 'ACTIVE' && maxUses > 0 && usedCount >= maxUses
    ? 'EXHAUSTED'
    : row.status === 'ACTIVE' && validUntil && validUntil < todayIso
      ? 'EXPIRED'
      : row.status;
  return {
    id: row.id,
    libraryId: row.library_id,
    code: row.code,
    discountType: row.discount_type,
    discountValue: Number(row.discount_value),
    currency: row.currency,
    currencyCode: row.currency,
    amountUnit: 'major',
    usedCount,
    maxUses,
    validFrom,
    validUntil,
    branchApplicability: row.branch_applicability,
    status: effectiveStatus,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

@Injectable()
export class AdminMembersCouponsMapper {
  toDomain(row: CouponSqlRow): AdminMembersCouponDomain {
    return mapCouponRow(row);
  }
}
