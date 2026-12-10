// RESPONSIBILITY: Ambient host contract types for standalone branches-overview compilation/testing.
// FLOW: branches-overview tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

export interface StandalonePlatformActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly requestId: string;
  readonly expiresAtMs: number;
}

export interface StandalonePaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}
