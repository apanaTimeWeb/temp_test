// RESPONSIBILITY: Ambient host contract types for standalone security-audit-logs compilation/testing.
// FLOW: tests -> contracts/core-contracts.stub.ts

export interface StandaloneAuditLogsActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}
