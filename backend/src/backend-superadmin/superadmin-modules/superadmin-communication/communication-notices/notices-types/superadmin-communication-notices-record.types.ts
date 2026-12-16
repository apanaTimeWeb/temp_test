// RESPONSIBILITY: Shared domain record type for communication-notices.
// FLOW: SuperadminCommunicationNoticesOverviewRepository | SuperadminCommunicationNoticesService -> superadmin-communication-notices-record.types.ts

export interface CommunicationNoticeRecord {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly validTill: string;
  readonly targetLibrariesCount: number;
  readonly status: 'ACTIVE' | 'EXPIRED';
  readonly postedBy?: string;
  readonly createdAt: string;
  readonly lastBroadcastAt?: string;
}

export interface CommunicationNoticeAuditContext {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation:
    | 'COMMUNICATION.NOTICE.CREATED'
    | 'COMMUNICATION.NOTICE.UPDATED'
    | 'COMMUNICATION.NOTICE.BROADCAST'
    | 'COMMUNICATION.NOTICE.DELETED';
  readonly requestId?: string;
  readonly ipAddress?: string | null;
  readonly oldValue?: CommunicationNoticeRecord | null;
  readonly newValue?: Record<string, unknown> | null;
}
