// RESPONSIBILITY: Ambient host contract types for standalone libraries-profile-configuration compilation/testing.
// FLOW: Local harness/tests -> core-contracts.stub.ts -> decouples standalone verification from host monolith.

export interface StandalonePlatformActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly requestId: string;
  readonly expiresAtMs: number;
}
