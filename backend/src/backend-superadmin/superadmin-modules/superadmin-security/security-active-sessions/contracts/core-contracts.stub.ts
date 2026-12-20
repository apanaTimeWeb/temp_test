// RESPONSIBILITY: Ambient host contract types for standalone security-active-sessions compilation/testing.
// FLOW: tests/harness -> contracts/core-contracts.stub.ts

export interface StandaloneActiveSessionsActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}
