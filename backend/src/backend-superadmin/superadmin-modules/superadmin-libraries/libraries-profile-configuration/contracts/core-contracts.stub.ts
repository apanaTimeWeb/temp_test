// RESPONSIBILITY: Ambient host contract types for standalone libraries-profile-configuration compilation/testing.
// FLOW: libraries-profile-configuration tests/harness -> core-contracts.stub.ts -> in-memory idempotency/audit/outbox ports

export interface StandalonePlatformActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly requestId: string;
  readonly expiresAtMs: number;
  readonly roleId?: string;
  readonly ipAddress?: string;
}
