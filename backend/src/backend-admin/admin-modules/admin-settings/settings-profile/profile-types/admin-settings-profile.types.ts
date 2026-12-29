// RESPONSIBILITY: Isolated types for admin settings profile repository, audit, and outbox operations.
// FLOW: AdminSettingsProfileService | AdminSettingsProfileReadRepository | AdminSettingsProfileWriteRepository -> admin-settings-profile.types.ts

export interface UpsertProfileSettingInput {
  readonly libraryId: string;
  readonly libraryName: string;
  readonly contactEmail: string;
  readonly contactPhone: string;
  readonly businessTimezone: string;
  readonly currencyCode: string;
  readonly initials?: string | null;
  readonly logoUrl?: string | null;
  readonly bio?: string | null;
}

export interface AdminSettingsProfileActor {
  readonly actorId?: string;
  readonly actorRole?: string;
  readonly sessionId?: string;
}

export interface AdminSettingsProfileAuditInput {
  readonly libraryId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown>;
}

export interface AdminSettingsProfileOutboxInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface AdminSettingsProfileLibraryFallbackRow {
  readonly id: string;
  readonly name?: string | null;
  readonly contact_email?: string | null;
  readonly contact_phone?: string | null;
  readonly timezone?: string | null;
}

export interface AdminSettingsProfileUserCredentialRow {
  readonly id: string;
  readonly email: string;
  readonly password_hash: string | null;
}

export interface AdminSettingsProfileSignedInAccountRow {
  readonly id: string;
  readonly display_name: string | null;
  readonly email: string | null;
  readonly username: string | null;
}
