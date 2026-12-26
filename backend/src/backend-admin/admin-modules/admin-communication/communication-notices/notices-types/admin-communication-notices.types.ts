// RESPONSIBILITY: Internal SQL row, filter, write, audit, and outbox types for communication notices.
// FLOW: mappers | repositories | services -> admin-communication-notices.types.ts

import type { AdminNoticePriorityType } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

export interface AdminNoticeSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string | null;
  readonly branch_name?: string | null;
  readonly superadmin_notice_id: string | null;
  readonly title: string;
  readonly message: string;
  readonly valid_till: Date | string;
  readonly is_pinned?: boolean | null;
  readonly status?: string | null;
  readonly publish_at?: Date | string | null;
  readonly published_at?: Date | string | null;
  readonly read_count?: number | string | null;
  readonly priority: string;
  readonly channels: string[] | null;
  readonly created_by_id?: string | null;
  readonly updated_by_id?: string | null;
  readonly created_by_name?: string | null;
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
  readonly branchId: string | null;
  readonly superadminNoticeId: string | null;
  readonly title: string;
  readonly message: string;
  readonly validTill: string;
  readonly isPinned?: boolean;
  readonly status?: string;
  readonly publishAt?: string | null;
  readonly publishedAt?: string | null;
  readonly priority: AdminNoticePriorityType;
  readonly channels: string[];
  readonly createdById?: string | null;
  readonly createdByName?: string | null;
}

export interface AdminNoticeUpdateInput {
  readonly libraryId: string;
  readonly id: string;
  readonly branchId?: string | null;
  readonly setAllBranches?: boolean;
  readonly title?: string;
  readonly message?: string;
  readonly validTill?: string;
  readonly isPinned?: boolean;
  readonly status?: string;
  readonly publishAt?: string | null;
  readonly publishedAt?: string | null;
  readonly priority?: AdminNoticePriorityType;
  readonly channels?: string[];
  readonly updatedById?: string | null;
  readonly scopedBranchId?: string;
}

export interface AdminNoticeBroadcastSqlRow {
  readonly id: string;
  readonly branch_id: string | null;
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
