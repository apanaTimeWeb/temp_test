// RESPONSIBILITY: Host-contract stub for standalone compilation & testing of attendance-monthly-history (Rule 0H/0I, <= 7 slots).
// NOTE: Test/standalone stub only; never imported by production host DI wiring.

export interface MonthlyHistoryTenantContextStub {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly actorId: string;
  readonly roles: readonly string[];
}

export interface MonthlyHistoryPaginationMetaStub {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface MonthlyHistoryApiResponseStub<T> {
  readonly success: boolean;
  readonly statusCode: number;
  readonly message: string;
  readonly requestId: string;
  readonly data: T | null;
  readonly meta?: MonthlyHistoryPaginationMetaStub;
}

export const MONTHLY_HISTORY_CONTRACT_SLOTS = [
  'TenantContext',
  'ApiResponse',
  'PaginationMeta',
  'AuthGuard',
  'DatabaseConnection',
] as const;
