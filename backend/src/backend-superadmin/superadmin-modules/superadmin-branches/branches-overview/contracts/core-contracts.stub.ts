// RESPONSIBILITY: Ambient host contract types for standalone branches-overview compilation/testing.
// FLOW: Local harness/tests -> core-contracts.stub.ts -> decouples standalone verification from host monolith.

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
