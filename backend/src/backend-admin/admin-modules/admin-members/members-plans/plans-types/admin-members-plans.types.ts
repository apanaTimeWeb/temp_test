// RESPONSIBILITY: Shared SQL row, filter, input, and actor types for admin membership plans.
// FLOW: mappers | repositories | services | controllers -> admin-members-plans.types.ts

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
  readonly applicable_shift_ids?: string[] | null;
  readonly shift_selection_mode?: string | null;
  readonly compare_price_minor?: string | number | null;
  readonly status: string;
  readonly subscribers?: number | string | null;
  readonly created_at: Date | string;
}

export interface AdminPlanActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface AdminPlanListFilter {
  readonly libraryId: string;
  readonly status?: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
}

export interface AdminPlanCreateInput {
  readonly libraryId: string;
  readonly name: string;
  readonly priceMinor: number;
  readonly currency: string;
  readonly durationLabel: string;
  readonly durationDays: number;
  readonly features: string[];
  readonly shiftRatesMinor: Record<string, number> | null;
  readonly multiShiftDiscount: string | null;
  readonly branchApplicability: string | null;
  readonly applicableShiftIds: string[];
  readonly shiftSelectionMode: string;
  readonly comparePriceMinor: number | null;
}

export interface AdminPlanUpdatePatch {
  readonly name?: string;
  readonly priceMinor?: number;
  readonly durationLabel?: string;
  readonly durationDays?: number;
  readonly features?: string[];
  readonly shiftRatesMinor?: Record<string, number> | null;
  readonly multiShiftDiscount?: string;
  readonly branchApplicability?: string;
  readonly applicableShiftIds?: string[];
  readonly shiftSelectionMode?: string;
  readonly comparePriceMinor?: number | null;
  readonly status?: string;
}

export interface AdminPlanAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown>;
}

export interface AdminPlanOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface AdminPlansKpisSqlRow {
  readonly total_plans: string | number;
  readonly active_plans: string | number;
  readonly inactive_plans: string | number;
  readonly total_subscribers: string | number;
}
