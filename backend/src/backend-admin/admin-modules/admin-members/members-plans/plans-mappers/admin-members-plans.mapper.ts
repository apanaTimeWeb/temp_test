// RESPONSIBILITY: Pure mapper and LIKE escaper for admin_membership_plans (Rule 89).
// FLOW: AdminMembersPlansRepository -> admin-members-plans.mapper.ts -> domain output

import { Injectable } from '@nestjs/common';

import type { AdminMembersPlanDomain } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';
import type { AdminMembershipPlanDbRow } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-types/admin-members-plans.types.js';

export type { AdminMembershipPlanDbRow };

/** Escapes SQL LIKE wildcards (%, _, \) for ESCAPE '\' predicates. */
export function escapePlanLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

export function mapPlanRow(row: AdminMembershipPlanDbRow): AdminMembersPlanDomain {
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
    applicableShiftIds: Array.isArray(row.applicable_shift_ids) ? row.applicable_shift_ids.map((id) => String(id)) : [],
    shiftSelectionMode: typeof row.shift_selection_mode === 'string' && row.shift_selection_mode ? row.shift_selection_mode : 'ALL_SHIFTS',
    comparePriceMinor: row.compare_price_minor !== undefined && row.compare_price_minor !== null ? String(row.compare_price_minor) : null,
    status: row.status,
    ...(row.subscribers !== undefined && row.subscribers !== null ? { subscribers: Number(row.subscribers) } : {}),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

@Injectable()
export class AdminMembersPlansMapper {
  /** Maps an admin_membership_plans SQL row to its pure domain model. */
  toDomain(row: AdminMembershipPlanDbRow): AdminMembersPlanDomain {
    return mapPlanRow(row);
  }
}
