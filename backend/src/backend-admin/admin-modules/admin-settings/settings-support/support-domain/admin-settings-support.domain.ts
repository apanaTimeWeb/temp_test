// RESPONSIBILITY: Pure domain model for admin support tickets (Rule 89).
// FLOW: AdminSettingsSupportCommandController | AdminSettingsSupportMapper | AdminSettingsSupportQueryController | AdminSettingsSupportReadRepository | +2 more -> admin-settings-support.domain.ts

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
