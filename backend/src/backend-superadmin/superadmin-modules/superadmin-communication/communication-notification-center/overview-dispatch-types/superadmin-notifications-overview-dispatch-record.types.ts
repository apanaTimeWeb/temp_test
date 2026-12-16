// RESPONSIBILITY: Shared domain record type for notifications-overview-dispatch.
// FLOW: SuperadminNotificationsOverviewDispatchReadRepository | SuperadminNotificationsOverviewDispatchService -> superadmin-notifications-overview-dispatch-record.types.ts

export interface NotificationDispatchTargetAccount {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  readonly email: string;
  readonly phone: string;
  readonly planName: string;
  readonly branchCount: number;
  readonly status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL';
}

export interface NotificationDispatchRecord {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly message?: string;
  readonly targetScope: string;
  readonly targetAccountId?: string | null;
  readonly targetRole?: string;
  readonly targetAccount?: NotificationDispatchTargetAccount | null;
  readonly targetRecipient?: {
    readonly name: string;
    readonly email?: string;
    readonly phone?: string;
    readonly role?: string;
  };
  readonly channels: readonly string[];
  readonly priority: string;
  readonly status: 'QUEUED' | 'DISPATCHED' | 'SENT' | 'DELIVERED' | 'PENDING' | 'FAILED' | 'BOUNCED';
  readonly failureReason?: string | null;
  readonly retryCount?: number;
  readonly maxRetries?: number;
  readonly createdAt: string;
  readonly sentAt?: string | null;
  readonly deliveredAt?: string | null;
  readonly lastRetryAt?: string | null;
  readonly idempotencyKey?: string;
  readonly read?: boolean;
}

export interface NotificationDispatchFilter {
  readonly category?: string;
  readonly channel?: string;
  readonly status?: string;
  readonly targetScope?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface NotificationDispatchAuditContext {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: 'COMMUNICATION.NOTIFICATION.DISPATCHED' | 'COMMUNICATION.NOTIFICATION.RETRIED';
  readonly oldValue?: NotificationDispatchRecord | null;
  readonly recordDeliveryLogs?: boolean;
  readonly recipientOverride?: string;
}
