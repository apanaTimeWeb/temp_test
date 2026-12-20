// RESPONSIBILITY: Host-contract stub for standalone compilation & testing of attendance-daily (Rule 0H/0I, <= 7 slots).
// NOTE: Test/standalone stub only; never imported by production host DI wiring.

export interface AttendanceDailyTenantContextStub {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly actorId: string;
  readonly roles: readonly string[];
}

export interface AttendanceDailyPaginationMetaStub {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface AttendanceDailyApiResponseStub<T> {
  readonly success: boolean;
  readonly statusCode: number;
  readonly message: string;
  readonly requestId: string;
  readonly data: T | null;
  readonly meta?: AttendanceDailyPaginationMetaStub;
}

export interface AttendanceDailyEventPublisherStub {
  publish(eventType: string, payload: Readonly<Record<string, unknown>>): Promise<void>;
}

export interface AttendanceDailyAuditLoggerStub {
  log(entry: Readonly<Record<string, unknown>>): Promise<void>;
}

export const ATTENDANCE_DAILY_CONTRACT_SLOTS = [
  'TenantContext',
  'ApiResponse',
  'PaginationMeta',
  'AuthGuard',
  'IdempotencyInterceptor',
  'EventPublisher',
  'AuditLogger',
] as const;
