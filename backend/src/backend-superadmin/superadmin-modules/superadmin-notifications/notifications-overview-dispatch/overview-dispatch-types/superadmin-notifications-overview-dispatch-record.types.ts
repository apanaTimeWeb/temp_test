// RESPONSIBILITY: Shared domain record type for notifications-overview-dispatch.
export interface NotificationDispatchRecord {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly targetScope: string;
  readonly channels: readonly string[];
  readonly priority: string;
  readonly status: 'QUEUED' | 'DISPATCHED';
  readonly createdAt: string;
}
