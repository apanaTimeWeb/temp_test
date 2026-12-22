// RESPONSIBILITY: Internal SQL row, filter, write, audit, and outbox types for communication notices.
// FLOW: mappers | repositories | services -> admin-communication-notices.types.ts

import type { AdminNoticePriorityType } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

export interface AdminNoticeSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string;
  readonly branch_name?: string | null;
  readonly superadmin_notice_id: string | null;
  readonly title: string;
  readonly message: string;
  readonly valid_till: Date | string;
  readonly priority: string;
  readonly channels: string[] | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

export interface AdminNoticeListFilter {
  readonly libraryId: string;
  readonly branchId?: string;
  readonly priority?: AdminNoticePriorityType;
  readonly activeOnly?: boolean;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
}

export interface AdminNoticeCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly superadminNoticeId: string | null;
  readonly title: string;
  readonly message: string;
  readonly validTill: string;
  readonly priority: AdminNoticePriorityType;
  readonly channels: string[];
}

export interface AdminNoticeUpdateInput {
  readonly libraryId: string;
  readonly id: string;
  readonly branchId?: string;
  readonly title?: string;
  readonly message?: string;
  readonly validTill?: string;
  readonly priority?: AdminNoticePriorityType;
  readonly channels?: string[];
  readonly scopedBranchId?: string;
}

export interface AdminNoticeBroadcastSqlRow {
  readonly id: string;
  readonly branch_id: string;
  readonly title: string;
  readonly channels: string[] | null;
  readonly updated_at: Date | string;
}

export interface AdminNoticeAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
}

export interface AdminNoticeOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}
