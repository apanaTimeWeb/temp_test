// RESPONSIBILITY: Ambient host contract types for standalone navigation-shell compilation/testing.
export interface StandaloneNavigationActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}
