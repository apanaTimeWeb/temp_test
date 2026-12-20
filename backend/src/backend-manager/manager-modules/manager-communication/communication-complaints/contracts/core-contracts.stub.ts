// RESPONSIBILITY: Host-contract stub for standalone compilation & testing of communication-complaints (Rule 0H/0I, <= 7 slots).
// NOTE: Test/standalone stub only; never imported by production host DI wiring.

export interface ComplaintsTenantContextStub {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly actorId: string;
  readonly roles: readonly string[];
}

export interface ComplaintsPaginationMetaStub {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface ComplaintsApiResponseStub<T> {
  readonly success: boolean;
  readonly statusCode: number;
  readonly message: string;
  readonly requestId: string;
  readonly data: T | null;
  readonly meta?: ComplaintsPaginationMetaStub;
}

export interface ComplaintsEventPublisherStub {
  publish(eventType: 'COMMUNICATION.COMPLAINT.SUBMITTED' | 'COMMUNICATION.COMPLAINT.STATUS_UPDATED', payload: Readonly<Record<string, unknown>>): Promise<void>;
}

export interface ComplaintsAuditLoggerStub {
  log(entry: Readonly<Record<string, unknown>>): Promise<void>;
}

export const COMPLAINTS_CONTRACT_SLOTS = [
  'TenantContext',
  'ApiResponse',
  'PaginationMeta',
  'AuthGuard',
  'IdempotencyInterceptor',
  'EventPublisher',
  'AuditLogger',
] as const;
