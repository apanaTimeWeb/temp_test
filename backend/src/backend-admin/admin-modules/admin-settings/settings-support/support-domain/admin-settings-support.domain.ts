// RESPONSIBILITY: Pure domain model for admin support tickets (Rule 89).
// FLOW: AdminSettingsSupportCommandController | AdminSettingsSupportMapper | AdminSettingsSupportQueryController | AdminSettingsSupportReadRepository | +2 more -> admin-settings-support.domain.ts

export interface AdminSettingsSupportTicketMessage {
  readonly id: string;
  readonly sender: string;
  readonly role:
    | 'tenant_admin'
    | 'library_admin'
    | 'manager'
    | 'branch_manager'
    | 'admin'
    | 'superadmin'
    | 'support_agent'
    | 'system';
  readonly timestamp: string;
  readonly text: string;
}

export interface AdminSettingsSupportTicketDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly ticketCode: string;
  readonly category: string;
  readonly subject: string;
  readonly description: string;
  readonly priority: string;
  readonly status: string;
  readonly repliesCount: number;
  readonly superadminTicketId: string | null;
  readonly messages?: AdminSettingsSupportTicketMessage[];
  readonly resolutionNotes?: string | null;
  readonly attachmentName?: string | null;
  readonly attachmentMime?: string | null;
  readonly attachmentSizeBytes?: number | null;
  readonly createdByUserId?: string | null;
  readonly createdByName?: string | null;
  readonly createdByRole?: string | null;
  readonly createdAt: string;
}

export interface AdminSettingsSupportAnnouncementDomain {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly priority: string;
  readonly category: string;
  readonly publishedAt: string;
  readonly validTill: string | null;
}
