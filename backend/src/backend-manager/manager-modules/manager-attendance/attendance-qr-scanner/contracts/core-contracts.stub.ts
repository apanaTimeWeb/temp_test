// RESPONSIBILITY: Host-contract stub for standalone compilation & testing of attendance-qr-scanner (Rule 0H/0I, <= 7 slots).
// NOTE: Test/standalone stub only; never imported by production host DI wiring.

export interface QrScannerTenantContextStub {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly actorId: string;
  readonly roles: readonly string[];
}

export interface QrScannerPaginationMetaStub {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface QrScannerApiResponseStub<T> {
  readonly success: boolean;
  readonly statusCode: number;
  readonly message: string;
  readonly requestId: string;
  readonly data: T | null;
  readonly meta?: QrScannerPaginationMetaStub;
}

export interface QrScannerAuditLoggerStub {
  log(entry: Readonly<Record<string, unknown>>): Promise<void>;
}

export const QR_SCANNER_CONTRACT_SLOTS = [
  'TenantContext',
  'ApiResponse',
  'PaginationMeta',
  'AuthGuard',
  'IdempotencyInterceptor',
  'AuditLogger',
] as const;
