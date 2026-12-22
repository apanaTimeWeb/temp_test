// RESPONSIBILITY: Ambient host contract types for standalone security-ip-firewall compilation/testing.
// FLOW: tests -> contracts/core-contracts.stub.ts

export interface StandaloneIpFirewallActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}
