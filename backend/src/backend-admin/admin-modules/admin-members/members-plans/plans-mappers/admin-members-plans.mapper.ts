// RESPONSIBILITY: Pure mapper for admin_membership_plans (Rule 89).
// FLOW: AdminMembersPlansRepository -> AdminMembersPlansMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { AdminMembersPlanDomain } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';

export interface AdminMembershipPlanDbRow {
  readonly id: string;
  readonly library_id: string;
  readonly name: string;
  readonly price_minor: string;
  readonly currency: string;
  readonly duration_label: string;
  readonly duration_days: number;
  readonly features: string[];
  readonly shift_rates_minor: Record<string, number> | null;
  readonly multi_shift_discount: string | null;
  readonly branch_applicability: string | null;
  readonly status: string;
  readonly subscribers?: number | string | null;
  readonly created_at: Date | string;
}

@Injectable()
export class AdminMembersPlansMapper {
  toDomain(row: AdminMembershipPlanDbRow): AdminMembersPlanDomain {
    return {
      id: row.id,
      libraryId: row.library_id,
      name: row.name,
      priceMinor: String(row.price_minor),
      currency: row.currency,
      durationLabel: row.duration_label,
      durationDays: Number(row.duration_days),
      features: Array.isArray(row.features) ? row.features : [],
      shiftRatesMinor: row.shift_rates_minor,
      multiShiftDiscount: row.multi_shift_discount,
      branchApplicability: row.branch_applicability,
      status: row.status,
      ...(row.subscribers !== undefined && row.subscribers !== null ? { subscribers: Number(row.subscribers) } : {}),
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }
}
