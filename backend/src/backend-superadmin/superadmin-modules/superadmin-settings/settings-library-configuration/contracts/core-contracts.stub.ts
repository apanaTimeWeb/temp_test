// RESPONSIBILITY: Ambient host contract types for standalone settings-library-configuration compilation/testing.
// FLOW: tests -> contracts/core-contracts.stub.ts

export interface StandaloneLibraryConfigurationActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}
