// RESPONSIBILITY: Pure domain model for branch notices.
// FLOW: AdminCommunicationNoticeCreateDto | AdminCommunicationNoticesCommandController | AdminCommunicationNoticesQueryController | AdminCommunicationNoticesRepository | +2 more -> admin-communication-notices.domain.ts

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

export interface AdminCommunicationNoticeBroadcastDomain {
  readonly id: string;
  readonly title: string;
  readonly recipientCount: number;
  readonly channels: readonly string[];
  readonly broadcastedAt: string;
}
