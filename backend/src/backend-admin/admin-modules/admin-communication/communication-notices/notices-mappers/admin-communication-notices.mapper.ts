// RESPONSIBILITY: Pure mapper transforming admin_notices rows with safe local DATE formatting and LIKE escaping.
// FLOW: repositories -> admin-communication-notices.mapper.ts -> domain model

import { ADMIN_COMMUNICATION_NOTICES_DATE_RE } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';

import type {
  AdminCommunicationNoticeDomain,
  AdminNoticePriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';
import type { AdminNoticeSqlRow } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-types/admin-communication-notices.types.js';

function formatOptionalIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  return String(value);
}

export function formatNoticeDateOnly(value: Date | string | null | undefined): string {
  if (!value) return '';
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    // pg parses DATE columns as local-midnight Date objects; use local getters to avoid IST->UTC day shift
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

export function isValidCalendarDate(value: string): boolean {
  if (!ADMIN_COMMUNICATION_NOTICES_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

export function mapAdminNoticeRow(row: AdminNoticeSqlRow): AdminCommunicationNoticeDomain {
  const normalizedBranchId = row.branch_id ?? null;
  const trimmedStatus = typeof row.status === 'string' ? row.status.trim() : '';
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: normalizedBranchId,
    branchName: row.branch_name ?? (normalizedBranchId === null ? 'All Branches' : null),
    audienceScope: normalizedBranchId === null ? 'ALL_BRANCHES' : 'SINGLE_BRANCH',
    superadminNoticeId: row.superadmin_notice_id,
    title: row.title,
    message: row.message,
    validTill: formatNoticeDateOnly(row.valid_till),
    ...(typeof row.is_pinned === 'boolean' ? { isPinned: row.is_pinned } : {}),
    ...(trimmedStatus ? { status: trimmedStatus } : {}),
    ...(row.publish_at !== undefined ? { publishAt: formatOptionalIso(row.publish_at) } : {}),
    ...(row.published_at !== undefined ? { publishedAt: formatOptionalIso(row.published_at) } : {}),
    ...(row.read_count !== undefined && row.read_count !== null ? { readCount: Math.max(0, Number(row.read_count) || 0) } : {}),
    priority: row.priority as AdminNoticePriorityType,
    channels: Array.isArray(row.channels) ? row.channels : [],
    createdById: row.created_by_id ?? null,
    createdByName: row.created_by_name ?? null,
    updatedById: row.updated_by_id ?? null,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
