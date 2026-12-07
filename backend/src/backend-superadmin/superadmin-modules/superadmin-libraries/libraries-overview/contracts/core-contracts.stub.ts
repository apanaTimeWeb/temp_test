// RESPONSIBILITY: Ambient host contract types for standalone libraries-overview compilation/testing.
// FLOW: Local harness/tests -> core-contracts.stub.ts -> decouples standalone verification from host monolith.

/**
 * Verified Superadmin actor context passed by host authentication guard.
 */
export interface StandalonePlatformActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly requestId: string;
  readonly expiresAtMs: number;
}

/**
 * Minimal canonical pagination metadata contract (Rule 94).
 */
export interface StandalonePaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}
