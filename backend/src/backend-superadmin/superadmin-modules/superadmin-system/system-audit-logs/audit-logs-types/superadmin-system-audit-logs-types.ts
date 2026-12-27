// RESPONSIBILITY: Domain contracts and repository port for superadmin-system-audit-logs.
// FLOW: Controller/Service/Repository -> superadmin-system-audit-logs-types.ts

export interface SystemAuditLogRecord {
  readonly id: string;
  readonly actorId: string;
  readonly actorRole?: string | null;
  readonly action: string;
  readonly occurredAt: string;
  readonly outcome?: string;
  readonly resourceType?: string | null;
  readonly resourceId?: string | null;
  readonly libraryId?: string | null;
  readonly requestId?: string | null;
  readonly ip?: string | null;
  readonly reason?: string | null;
  readonly detail?: string | null;
}

export interface SystemAuditLogQueryFilter {
  readonly action?: string;
  readonly actorId?: string;
  readonly libraryId?: string;
  readonly search?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface SystemAuditLogsSummary {
  readonly total: number;
  readonly createdCount: number;
  readonly deletedCount: number;
  readonly uniqueActors: number;
}

export interface SystemAuditLogPaginatedResult {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly summary: SystemAuditLogsSummary;
  readonly items: readonly SystemAuditLogRecord[];
}

export interface SystemAuditLogsRepositoryPort {
  listPaginated(filter?: SystemAuditLogQueryFilter): Promise<SystemAuditLogPaginatedResult>;
}
