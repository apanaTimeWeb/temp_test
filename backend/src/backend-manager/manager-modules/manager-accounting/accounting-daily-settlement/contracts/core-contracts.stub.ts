// RESPONSIBILITY: Ambient core host contract stubs for standalone accounting-daily-settlement compilation (Rule 0A.2, Gate 10).
// Matches host public signatures from src/core/* and backend-manager/manager-core/*.

export interface ManagerTenantContextStub {
  readonly libraryId: string;
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles: readonly string[];
}

export interface PaginationMetaStub {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface ApiSuccessStub<T> {
  readonly success: true;
  readonly message: string;
  readonly data: T;
  readonly meta?: PaginationMetaStub;
  readonly requestId: string;
  readonly statusCode?: number;
}

export interface OutboxEventPayloadStub {
  readonly eventId: string;
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly schemaVersion: number;
}

export interface AuditLogEntryStub {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly libraryId: string;
  readonly oldValue: Readonly<Record<string, unknown>> | null;
  readonly newValue: Readonly<Record<string, unknown>>;
  readonly detail: string;
}
