// RESPONSIBILITY: Helper builders for complete notice audit snapshots and RBAC-safe audienceScope resolution.
// FLOW: AdminCommunicationNoticesService -> admin-communication-notices-audit.helper.ts

import {
  AdminCommunicationNoticesForbiddenException,
  AdminCommunicationNoticesValidationException,
  type AdminNoticeFieldError,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-exceptions/admin-communication-notices.exceptions.js';

import type { ValidationError } from 'class-validator';
import type {
  AdminCommunicationNoticeDomain,
  AdminNoticeAudienceScope,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

export function flattenNoticeErrors(errors: ValidationError[], prefix = ''): AdminNoticeFieldError[] {
  const out: AdminNoticeFieldError[] = [];
  for (const err of errors) {
    const field = prefix ? `${prefix}.${err.property}` : err.property;
    if (err.constraints) for (const message of Object.values(err.constraints)) out.push({ field, message });
    if (err.children && err.children.length > 0) out.push(...flattenNoticeErrors(err.children, field));
  }
  return out;
}

export function buildNoticeAuditSnapshot(notice: AdminCommunicationNoticeDomain): Record<string, unknown> {
  return {
    branchId: notice.branchId,
    audienceScope: notice.audienceScope ?? (notice.branchId === null ? 'ALL_BRANCHES' : 'SINGLE_BRANCH'),
    title: notice.title,
    message: notice.message,
    priority: notice.priority,
    validTill: notice.validTill,
    channels: [...notice.channels],
    createdById: notice.createdById ?? null,
    createdByName: notice.createdByName ?? null,
  };
}

export function resolveCreateTargetBranch(
  branchId: string | undefined,
  audienceScope: AdminNoticeAudienceScope | undefined,
  scopedBranchId: string | undefined,
): string | null {
  const wantsAllBranches = audienceScope === 'ALL_BRANCHES' || (!branchId && !scopedBranchId);
  if (wantsAllBranches) {
    if (scopedBranchId) {
      throw new AdminCommunicationNoticesForbiddenException('Branch-scoped users cannot publish network-wide notices');
    }
    return null;
  }
  const target = (scopedBranchId ?? branchId)?.trim().toLowerCase();
  if (!target) {
    throw new AdminCommunicationNoticesValidationException('branchId is required for single-branch notices', [
      { field: 'branchId', message: 'Valid branchId UUID is required when audienceScope is SINGLE_BRANCH' },
    ]);
  }
  return target;
}

export function resolveUpdateTargetBranch(
  branchId: string | undefined,
  audienceScope: AdminNoticeAudienceScope | undefined,
  scopedBranchId: string | undefined,
): { targetBranchId?: string | null; setAllBranches: boolean } {
  if (audienceScope === 'ALL_BRANCHES') {
    if (scopedBranchId) {
      throw new AdminCommunicationNoticesForbiddenException('Branch-scoped users cannot convert notices to network-wide scope');
    }
    return { targetBranchId: null, setAllBranches: true };
  }
  if (audienceScope === 'SINGLE_BRANCH' && !branchId && !scopedBranchId) {
    throw new AdminCommunicationNoticesValidationException('branchId is required when switching to SINGLE_BRANCH', [
      { field: 'branchId', message: 'Valid branchId UUID is required' },
    ]);
  }
  return {
    targetBranchId: branchId?.toLowerCase(),
    setAllBranches: false,
  };
}
