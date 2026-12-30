// RESPONSIBILITY: Shared typed SQL row and repository input interfaces for admin coupons.
// FLOW: repositories | services | mappers -> admin-members-coupons.types.ts

export interface AdminCouponActorContext {
  readonly actorId?: string | undefined;
  readonly actorRole?: string | undefined;
}

export interface CouponSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly code: string;
  readonly discount_type: 'FLAT' | 'PERCENT';
  readonly discount_value: number;
  readonly currency: string;
  readonly used_count: number;
  readonly max_uses: number;
  readonly valid_from?: Date | string | null;
  readonly valid_until: Date | string;
  readonly branch_applicability: string | null;
  readonly status: string;
  readonly created_at: Date | string;
}

export interface CouponListFilter {
  readonly libraryId: string;
  readonly status?: string | undefined;
  readonly page: number;
  readonly limit: number;
  readonly search?: string | undefined;
  readonly branchApplicability?: string | undefined;
}

export interface CouponCreateInput {
  readonly libraryId: string;
  readonly code: string;
  readonly discountType: 'FLAT' | 'PERCENT';
  readonly discountValue: number;
  readonly currency: string;
  readonly maxUses: number;
  readonly validFrom?: string | null;
  readonly validUntil: string;
  readonly branchApplicability: string | null;
}

export interface CouponUpdatePatch {
  readonly status?: string | undefined;
  readonly maxUses?: number | undefined;
  readonly validFrom?: string | null | undefined;
  readonly validUntil?: string | undefined;
}

export interface CouponAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
}

export interface CouponOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface CouponKpisSqlRow {
  readonly total: string | number;
  readonly active: string | number;
  readonly expired: string | number;
  readonly disabled: string | number;
  readonly exhausted: string | number;
  readonly total_used: string | number;
}
