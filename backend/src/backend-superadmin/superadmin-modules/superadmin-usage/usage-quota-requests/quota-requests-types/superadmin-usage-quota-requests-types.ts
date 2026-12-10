// RESPONSIBILITY: Type definitions for usage-quota-requests.
// FLOW: SuperadminUsageQuotaRequestsAuthorizationService | SuperadminUsageQuotaRequestsCommandController | SuperadminUsageQuotaRequestsOrchestratorService | SuperadminUsageQuotaRequestsQueryController | +7 more -> superadmin-usage-quota-requests-types.ts

export type QuotaRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface QuotaRequestRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly libraryName: string;
  readonly resourceType: string;
  readonly currentLimit: number;
  readonly requestedLimit: number;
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
  readonly approvedCount: number;
  readonly rejectedCount: number;
  readonly totalAddonMrrInr: number;
}

export interface QuotaRequestsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}
