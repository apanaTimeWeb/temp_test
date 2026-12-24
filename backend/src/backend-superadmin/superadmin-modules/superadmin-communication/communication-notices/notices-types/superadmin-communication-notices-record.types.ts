// RESPONSIBILITY: Shared domain record type for communication-notices.
// FLOW: SuperadminCommunicationNoticesOverviewRepository | SuperadminCommunicationNoticesService -> superadmin-communication-notices-record.types.ts

export type CommunicationNoticeAudienceScope = 'ALL_LIBRARIES' | 'SPECIFIC_LIBRARIES';
export type CommunicationNoticeTargetRole = 'ADMIN' | 'MANAGER';
export type CommunicationNoticeDeliveryChannel = 'IN_APP' | 'WHATSAPP';
export type CommunicationNoticePriority = 'STANDARD' | 'URGENT' | 'EMERGENCY';

export interface CommunicationNoticeTargetLibrary {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  readonly city: string;
  readonly status: string;
}

export interface CommunicationNoticeRecord {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly validTill: string;
  readonly priority?: CommunicationNoticePriority;
  readonly category?: string;
  readonly targetLibrariesCount: number;
  readonly audienceScope: CommunicationNoticeAudienceScope;
  readonly targetLibraryIds: readonly string[];
  readonly targetRoles: readonly CommunicationNoticeTargetRole[];
  readonly deliveryChannels: readonly CommunicationNoticeDeliveryChannel[];
  readonly status: 'ACTIVE' | 'EXPIRED';
  readonly postedBy?: string;
  readonly postedByName?: string;
  readonly createdAt: string;
  readonly lastBroadcastAt?: string;
  readonly inAppBellSynced?: boolean;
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
