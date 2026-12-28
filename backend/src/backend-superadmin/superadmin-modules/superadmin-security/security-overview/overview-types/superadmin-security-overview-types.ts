// RESPONSIBILITY: Shared domain types and repository port interfaces for security-overview.
// FLOW: service/repository/controller/fixtures -> superadmin-security-overview-types.ts

export interface SecurityOverviewThreatEvent {
  readonly id: string;
  readonly timestamp: string;
  readonly event: string;
  readonly originIp: string;
  readonly location: string;
  readonly targetUser: string;
  readonly severity: 'Critical' | 'High' | 'Medium' | 'Low';
  readonly actionTaken: string;
  readonly status: 'Blocked' | 'Mitigated' | 'Monitoring';
}

export interface SecurityOverviewPosture {
  readonly securityScore: number;
  readonly activeSessionsCount: number;
  readonly blockedIpsCount: number;
  readonly activeThreatsCount: number;
  readonly failedLoginsCount: number;
  readonly threatEvents: readonly SecurityOverviewThreatEvent[];
  readonly mfaEnforcedRoles: readonly string[];
  readonly generatedAt: string;
}

export interface SecurityOverviewAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}

export interface SecurityOverviewActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface SecurityOverviewLibraryOption {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: string;
}

export interface SecurityOverviewIsolationProbeInput {
  readonly sourceLibraryId: string;
  readonly targetLibraryId: string;
  readonly endpoint: string;
}

export interface SecurityOverviewIsolationProbeResult {
  readonly status: number;
  readonly code: string;
  readonly message: string;
  readonly blocked: boolean;
  readonly timestamp: string;
}

export interface SecurityOverviewAdminAccount {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly role: string;
  readonly branch: string;
}

export interface SecurityOverviewImpersonationInput {
  readonly targetEmail: string;
  readonly durationMinutes: number;
  readonly readOnly: boolean;
  readonly reason: string;
}

export interface SecurityOverviewImpersonationResult {
  readonly sessionId: string;
  readonly targetEmail: string;
  readonly durationMinutes: number;
  readonly readOnly: boolean;
  readonly expiresAt: string;
  readonly loggedAt: string;
  readonly impersonation?: boolean;
  readonly accessToken?: string;
  readonly supportGrantId?: string | null;
}

export interface SecurityOverviewEnvelope<T> {
  readonly success: boolean;
  readonly data: T;
  readonly message: string;
}

export interface SecurityOverviewRepositoryPort {
  getPostureAsync(): Promise<SecurityOverviewPosture>;
  listLibrariesAsync(): Promise<ReadonlyArray<SecurityOverviewLibraryOption>>;
  runIsolationProbeAsync(
    input: SecurityOverviewIsolationProbeInput,
    auditMeta?: SecurityOverviewAuditMeta,
  ): Promise<SecurityOverviewIsolationProbeResult>;
  listAdminAccountsAsync(): Promise<ReadonlyArray<SecurityOverviewAdminAccount>>;
  startImpersonationSessionAsync(
    auditMeta: SecurityOverviewAuditMeta,
    input: SecurityOverviewImpersonationInput,
  ): Promise<SecurityOverviewImpersonationResult>;
}
