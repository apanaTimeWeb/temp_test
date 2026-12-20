// RESPONSIBILITY: Ambient host contract types for standalone security-login-security compilation/testing.
// FLOW: tests -> contracts/core-contracts.stub.ts

export interface StandaloneLoginSecurityActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}
