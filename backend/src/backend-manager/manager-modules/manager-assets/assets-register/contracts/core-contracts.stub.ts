// RESPONSIBILITY: Host-contract stub for standalone compilation & testing of assets-register (Rule 0H/0I, <= 7 slots).
// NOTE: Test/standalone stub only; never imported by production host DI wiring.

export interface AssetsRegisterTenantContextStub {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly actorId: string;
  readonly roles: readonly string[];
}

export interface AssetsRegisterPaginationMetaStub {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface AssetsRegisterApiResponseStub<T> {
  readonly success: boolean;
  readonly statusCode: number;
  readonly message: string;
  readonly requestId: string;
  readonly data: T | null;
  readonly meta?: AssetsRegisterPaginationMetaStub;
}

export interface AssetsRegisterEventPublisherStub {
  publish(eventType: 'ASSETS.REGISTER.CREATED' | 'ASSETS.REGISTER.UPDATED' | 'ASSETS.REGISTER.DELETED', payload: Readonly<Record<string, unknown>>): Promise<void>;
}

export interface AssetsRegisterAuditLoggerStub {
  log(entry: Readonly<Record<string, unknown>>): Promise<void>;
}

export const ASSETS_REGISTER_CONTRACT_SLOTS = [
  'TenantContext',
  'ApiResponse',
  'PaginationMeta',
  'AuthGuard',
  'IdempotencyInterceptor',
  'EventPublisher',
  'AuditLogger',
] as const;
