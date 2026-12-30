// RESPONSIBILITY: Internal TypeScript contracts for new admission actor scope and side-effect items.
// FLOW: controllers | services | repositories -> manager-members-new-admission.types.ts

export interface ManagerAdmissionActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface AdmissionOutboxEventItem {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface CouponLookupRow {
  readonly id: string;
  readonly code: string;
  readonly discount_type: 'FLAT' | 'PERCENT';
  readonly discount_value: number;
  readonly currency: string;
  readonly used_count: number;
  readonly max_uses: number;
  readonly valid_from?: string | null;
  readonly valid_until: string;
  readonly branch_applicability: string | null;
  readonly status: string;
  readonly is_expired: boolean;
  readonly is_not_yet_valid?: boolean;
}
