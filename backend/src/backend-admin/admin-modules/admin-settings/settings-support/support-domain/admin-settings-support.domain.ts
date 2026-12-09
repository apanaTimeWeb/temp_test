// RESPONSIBILITY: Pure domain model for admin support tickets (Rule 89).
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
