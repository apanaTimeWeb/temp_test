// RESPONSIBILITY: Isolated types for admin settings support actor, ticket creation, audit, outbox, and announcement DB rows.
// FLOW: service | repositories | controllers -> admin-settings-support.types.ts

export interface AdminSettingsSupportActor {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface CreateSupportTicketInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly category: string;
  readonly subject: string;
  readonly description: string;
  readonly priority: string;
  readonly createdByUserId?: string | null;
  readonly createdByRole?: string | null;
}

export interface AdminSettingsSupportAuditInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly reason: string;
  readonly newValue: Record<string, unknown>;
}

export interface AdminSettingsSupportOutboxInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

export interface AdminSupportAnnouncementDbRow {
  readonly id: string;
  readonly title?: string | null;
  readonly message?: string | null;
  readonly valid_till?: string | null;
  readonly status?: string | null;
  readonly priority?: string | null;
  readonly category?: string | null;
  readonly created_at?: Date | string | null;
  readonly updated_at: Date | string;
}
