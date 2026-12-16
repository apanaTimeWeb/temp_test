// RESPONSIBILITY: Pure mapper for admin_coupons (Rule 89).
// FLOW: AdminMembersCouponsRepository -> AdminMembersCouponsMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';

export interface AdminCouponDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly code: string;
  readonly discount_type: 'FLAT' | 'PERCENT';
  readonly discount_value: number;
  readonly currency: string;
  readonly used_count: number;
  readonly max_uses: number;
  readonly valid_until: string;
  readonly branch_applicability: string | null;
  readonly status: string;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminMembersCouponsMapper {
  toDomain(row: AdminCouponDbRow): AdminMembersCouponDomain {
    const usedCount = Number(row.used_count);
    const maxUses = Number(row.max_uses);
    const effectiveStatus =
      row.status === 'ACTIVE' && maxUses > 0 && usedCount >= maxUses ? 'EXHAUSTED' : row.status;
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
      validUntil: row.valid_until,
      branchApplicability: row.branch_applicability,
      status: effectiveStatus,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
