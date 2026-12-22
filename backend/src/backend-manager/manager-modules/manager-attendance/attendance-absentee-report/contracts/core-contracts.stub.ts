// RESPONSIBILITY: Host-contract stub for standalone compilation & testing of attendance-absentee-report (Rule 0H/0I, <= 7 slots).
// NOTE: Test/standalone stub only; never imported by production host DI wiring.

export interface AbsenteeReportTenantContextStub {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly actorId: string;
  readonly roles: readonly string[];
}

export interface AbsenteeReportPaginationMetaStub {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface AbsenteeReportApiResponseStub<T> {
  readonly success: boolean;
  readonly statusCode: number;
  readonly message: string;
  readonly requestId: string;
  readonly data: T | null;
  readonly meta?: AbsenteeReportPaginationMetaStub;
}

export interface AbsenteeReportEventPublisherStub {
  publish(eventType: 'COMMUNICATION.NOTIFICATION.DISPATCHED', payload: Readonly<Record<string, unknown>>): Promise<void>;
}

export interface AbsenteeReportAuditLoggerStub {
  log(entry: Readonly<Record<string, unknown>>): Promise<void>;
}

export const ABSENTEE_REPORT_CONTRACT_SLOTS = [
  'TenantContext',
  'ApiResponse',
  'PaginationMeta',
  'AuthGuard',
  'IdempotencyInterceptor',
  'EventPublisher',
  'AuditLogger',
] as const;
