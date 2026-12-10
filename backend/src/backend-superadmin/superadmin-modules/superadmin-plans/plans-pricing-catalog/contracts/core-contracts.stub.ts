// RESPONSIBILITY: Ambient host contract types for standalone plans-pricing-catalog compilation/testing.
// FLOW: plans-pricing-catalog tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

/**
 * Verified Superadmin actor context passed by host authentication guard.
 * Intent: Allow standalone compilation and mock testing without importing host globals.
 * Edge Cases: External dependency count strictly <= 7 per AI_REPAIR_SCOPE.md.
 * Side Effects: None.
 * AI Notes: Ambient stub only; runtime host uses `CorePlatformRequestService`.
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
