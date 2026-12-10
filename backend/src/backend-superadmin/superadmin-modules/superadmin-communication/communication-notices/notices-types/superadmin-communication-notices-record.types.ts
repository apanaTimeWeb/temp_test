// RESPONSIBILITY: Shared domain record type for communication-notices.
// FLOW: SuperadminCommunicationNoticesOverviewRepository | SuperadminCommunicationNoticesService -> superadmin-communication-notices-record.types.ts

export interface CommunicationNoticeRecord {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly validTill: string;
  readonly targetLibrariesCount: number;
  readonly status: 'ACTIVE' | 'EXPIRED';
  readonly createdAt: string;
  readonly lastBroadcastAt?: string;
}
