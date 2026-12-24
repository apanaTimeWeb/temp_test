// RESPONSIBILITY: Pure TypeScript contracts for libraries-profile-configuration (Rule 4).
// FLOW: SuperadminLibrariesProfileConfigurationCommandResponseDto | SuperadminLibrariesProfileConfigurationLibraryProfileQueryService | SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService | +1 more -> superadmin-libraries-profile-configuration-types.ts

export interface LibraryProfileSessionSummary {
  readonly id: string;
  readonly device: string;
  readonly browser: string | null;
  readonly location: string | null;
  readonly ipAddress: string | null;
  readonly lastSeenAt: string;
  readonly status: string;
  readonly isCurrent?: boolean;
}

export interface LibraryProfileConfigurationDomainRecord {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly revision: number;
  readonly role?: string;
  readonly status?: string;
  readonly hasAvatar?: boolean;
  readonly mfaEnabled?: boolean;
  readonly mfaMethod?: string | null;
  readonly activeSessions?: ReadonlyArray<LibraryProfileSessionSummary>;
  readonly activeSessionsTotal?: number;
}

export interface ProfileWriteActorMeta {
  readonly requestId?: string;
  readonly roleId?: string;
  readonly ipAddress?: string;
  readonly sessionId?: string;
}
