// RESPONSIBILITY: Pure domain model for branch notices.
export type AdminNoticePriorityType = 'STANDARD' | 'URGENT' | 'EMERGENCY';

export interface AdminCommunicationNoticeDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly superadminNoticeId: string | null;
  readonly title: string;
  readonly message: string;
  readonly validTill: string;
  readonly priority: AdminNoticePriorityType;
  readonly channels: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}
