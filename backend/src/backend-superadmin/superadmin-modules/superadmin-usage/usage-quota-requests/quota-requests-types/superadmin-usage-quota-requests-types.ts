// RESPONSIBILITY: Type definitions and repository port for usage-quota-requests.
// FLOW: Controllers/Services/Repositories -> superadmin-usage-quota-requests-types.ts

export type QuotaRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface QuotaRequestRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly libraryName: string;
  readonly planName?: string;
  readonly resourceType: string;
  readonly currentUsage?: number;
  readonly currentLimit: number;
  readonly requestedLimit: number;
  readonly unit?: string;
  readonly businessJustification?: string;
  readonly submittedBy?: {
    readonly name: string;
    readonly email: string;
    readonly role: string;
  };
  readonly submittedAt?: string;
  readonly approvedLimit: number | null;
  readonly addonFeeMonthlyInr: number;
  readonly status: QuotaRequestStatus;
  readonly reviewNotes?: string;
  readonly rejectionReason?: string;
  readonly requestedAt: string;
  readonly reviewedAt?: string;
  readonly reviewedBy?: string;
}

export interface QuotaRequestsKpiSummary {
  readonly totalRequests: number;
  readonly pendingCount: number;
  readonly pendingReviewCount: number;
  readonly approvedCount: number;
  readonly rejectedCount: number;
  readonly branchExpansionRequestsCount: number;
  readonly totalAddonMrrInr: number;
}

export interface QuotaRequestsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string | null;
}

export interface QuotaRequestsListFilter {
  readonly status?: string;
  readonly resourceType?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly format?: 'json' | 'rag';
}

export interface QuotaRequestsRepositoryPort {
  allAsync(): Promise<readonly QuotaRequestRecord[]>;
  findByIdAsync(id: string): Promise<QuotaRequestRecord | null>;
  listAsync(status?: string): Promise<readonly QuotaRequestRecord[]>;
  getKpisAsync?(): Promise<QuotaRequestsKpiSummary>;
  findPageAsync(filter: {
    status?: string;
    resourceType?: string;
    search?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly QuotaRequestRecord[];
    total: number;
    page: number;
    limit: number;
    summary: QuotaRequestsKpiSummary;
  }>;
  saveAsync(
    record: QuotaRequestRecord,
    operation: 'APPROVE_QUOTA_REQUEST' | 'REJECT_QUOTA_REQUEST',
    actor: QuotaRequestsActorContext,
  ): Promise<void>;
}
