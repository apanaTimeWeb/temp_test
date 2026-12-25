// RESPONSIBILITY: Pure domain model for branch notices.
// FLOW: AdminCommunicationNoticeCreateDto | AdminCommunicationNoticesCommandController | AdminCommunicationNoticesQueryController | AdminCommunicationNoticesRepository | +2 more -> admin-communication-notices.domain.ts

export type AdminNoticePriorityType = 'STANDARD' | 'URGENT' | 'EMERGENCY';
export type AdminNoticeComputedStatus = 'ACTIVE' | 'EXPIRED';
export type AdminNoticeAudienceScope = 'ALL_BRANCHES' | 'SINGLE_BRANCH';

export interface AdminCommunicationNoticeDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly branchName: string | null;
  readonly audienceScope?: AdminNoticeAudienceScope;
  readonly superadminNoticeId: string | null;
  readonly title: string;
  readonly message: string;
  readonly validTill: string;
  readonly isPinned?: boolean;
  readonly status?: string;
  readonly publishAt?: string | null;
  readonly publishedAt?: string | null;
  readonly readCount?: number;
  readonly priority: AdminNoticePriorityType;
  readonly channels: readonly string[];
  readonly createdById?: string | null;
  readonly createdByName?: string | null;
  readonly updatedById?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminCommunicationNoticeReadReceiptDomain {
  readonly noticeId: string;
  readonly read: true;
  readonly alreadyRead: boolean;
  readonly readAt: string | null;
}

export interface AdminCommunicationNoticeBroadcastDomain {
  readonly id: string;
  readonly title: string;
  readonly recipientCount: number;
  readonly channels: readonly string[];
  readonly broadcastedAt: string;
}
