// RESPONSIBILITY: Ambient host contract types for standalone settings-branding compilation/testing.
// FLOW: tests -> contracts/core-contracts.stub.ts

export interface StandaloneSettingsBrandingActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}
