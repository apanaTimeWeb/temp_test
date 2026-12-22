// RESPONSIBILITY: Ambient host contract types for standalone security-password-policy compilation/testing.
// FLOW: tests -> contracts/core-contracts.stub.ts

export interface StandalonePasswordPolicyActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}
