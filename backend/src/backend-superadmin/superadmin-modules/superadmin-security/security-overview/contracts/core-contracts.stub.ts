// RESPONSIBILITY: Ambient host contract types for standalone security-overview compilation/testing.
// FLOW: tests -> contracts/core-contracts.stub.ts

export interface StandaloneSecurityOverviewActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}
