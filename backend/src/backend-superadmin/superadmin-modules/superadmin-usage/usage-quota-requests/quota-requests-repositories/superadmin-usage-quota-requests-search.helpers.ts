// RESPONSIBILITY: Pure SQL mapping, escaping, audit normalization and error translation helpers for usage-quota-requests search repository (no DB I/O).
// FLOW: SuperadminUsageQuotaRequestsSearchRepository -> superadmin-usage-quota-requests-search.helpers.ts

import { isIP } from 'node:net';

import {
  SuperadminUsageQuotaRequestsConflictException,
  SuperadminUsageQuotaRequestsForbiddenException,
  SuperadminUsageQuotaRequestsInternalException,
  SuperadminUsageQuotaRequestsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.js';

import type {
  QuotaRequestRecord,
  QuotaRequestsActorContext,
  QuotaRequestsKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const QUOTA_REQUEST_SELECT_COLUMNS =
  'id, library_id, library_name, plan_name, resource_type, current_usage, current_limit, requested_limit, unit, business_justification, submitted_by_name, submitted_by_email, submitted_by_role, submitted_at, approved_limit, addon_fee_monthly_inr, status, review_notes, rejection_reason, requested_at, reviewed_at, reviewed_by';

export const QUOTA_REQUEST_SUMMARY_SQL = `SELECT
  COUNT(*)::int AS total_requests,
  COUNT(*) FILTER (WHERE UPPER(status) = 'PENDING')::int AS pending_count,
  COUNT(*) FILTER (WHERE UPPER(status) = 'APPROVED')::int AS approved_count,
  COUNT(*) FILTER (WHERE UPPER(status) = 'REJECTED')::int AS rejected_count,
  COUNT(*) FILTER (WHERE UPPER(resource_type) = 'BRANCH')::int AS branch_count,
  COALESCE(SUM(CASE WHEN UPPER(status) = 'APPROVED' THEN COALESCE(addon_fee_monthly_inr, 0) ELSE 0 END), 0)::float AS addon_mrr
FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL`;

export interface QuotaRequestRow {
  readonly id: string;
  readonly library_id: string;
  readonly library_name: string;
  readonly plan_name: string | null;
  readonly resource_type: QuotaRequestRecord['resourceType'];
  readonly current_usage: string | number | null;
  readonly current_limit: number;
  readonly requested_limit: number;
  readonly unit: string | null;
  readonly business_justification: string | null;
  readonly submitted_by_name: string | null;
  readonly submitted_by_email: string | null;
  readonly submitted_by_role: string | null;
  readonly submitted_at: Date | string | null;
  readonly approved_limit: number | null;
  readonly addon_fee_monthly_inr: string | number;
  readonly status: QuotaRequestRecord['status'];
  readonly review_notes: string | null;
  readonly rejection_reason: string | null;
  readonly requested_at: Date | string | null;
  readonly reviewed_at: Date | string | null;
  readonly reviewed_by: string | null;
}

export interface QuotaSummaryRow {
  readonly total_requests?: number;
  readonly pending_count?: number;
  readonly approved_count?: number;
  readonly rejected_count?: number;
  readonly branch_count?: number;
  readonly addon_mrr?: number;
}

export function escapeQuotaLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function toIsoOptional(value: Date | string | null | undefined): string | undefined {
  if (value == null) return undefined;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function mapQuotaRequestRow(row: QuotaRequestRow): QuotaRequestRecord {
  const submittedAt = toIsoOptional(row.submitted_at);
  const requestedAt = toIsoOptional(row.requested_at);
  const reviewedAt = toIsoOptional(row.reviewed_at);
  const hasSubmitter = row.submitted_by_name != null || row.submitted_by_email != null || row.submitted_by_role != null;
  return {
    id: row.id,
    libraryId: row.library_id,
    libraryName: row.library_name,
    ...(row.plan_name != null ? { planName: row.plan_name } : {}),
    resourceType: row.resource_type,
    ...(row.current_usage != null ? { currentUsage: Number(row.current_usage) } : {}),
    currentLimit: Number(row.current_limit ?? 0),
    requestedLimit: Number(row.requested_limit ?? 0),
    ...(row.unit != null ? { unit: row.unit } : {}),
    ...(row.business_justification != null ? { businessJustification: row.business_justification } : {}),
    ...(hasSubmitter ? { submittedBy: { name: row.submitted_by_name ?? '', email: row.submitted_by_email ?? '', role: row.submitted_by_role ?? '' } } : {}),
    ...(submittedAt !== undefined ? { submittedAt } : {}),
    approvedLimit: row.approved_limit != null ? Number(row.approved_limit) : null,
    addonFeeMonthlyInr: Number(row.addon_fee_monthly_inr ?? 0),
    status: row.status,
    ...(row.review_notes != null ? { reviewNotes: row.review_notes } : {}),
    ...(row.rejection_reason != null ? { rejectionReason: row.rejection_reason } : {}),
    requestedAt: requestedAt ?? new Date().toISOString(),
    ...(reviewedAt !== undefined ? { reviewedAt } : {}),
    ...(row.reviewed_by != null ? { reviewedBy: row.reviewed_by } : {}),
  };
}

export function mapQuotaSummaryRow(row?: QuotaSummaryRow): QuotaRequestsKpiSummary {
  const pendingCount = Number(row?.pending_count ?? 0);
  return Object.freeze({
    totalRequests: Number(row?.total_requests ?? 0),
    pendingCount,
    pendingReviewCount: pendingCount,
    approvedCount: Number(row?.approved_count ?? 0),
    rejectedCount: Number(row?.rejected_count ?? 0),
    branchExpansionRequestsCount: Number(row?.branch_count ?? 0),
    totalAddonMrrInr: Math.round(Number(row?.addon_mrr ?? 0) * 100) / 100,
  });
}

export function buildQuotaListWhereClause(filter: {
  status?: string;
  resourceType?: string;
  search?: string;
}): { whereClause: string; params: unknown[] } {
  const conditions: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];
  const status = filter.status?.trim();
  if (status && status.toUpperCase() !== 'ALL') {
    params.push(status.toUpperCase());
    conditions.push(`UPPER(status) = $${params.length}`);
  }
  const resourceType = filter.resourceType?.trim();
  if (resourceType && resourceType.toUpperCase() !== 'ALL') {
    params.push(resourceType.toUpperCase());
    conditions.push(`UPPER(resource_type) = $${params.length}`);
  }
  const search = filter.search?.trim();
  if (search) {
    params.push(`%${escapeQuotaLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(`(id ILIKE ${p} ESCAPE '\\' OR library_name ILIKE ${p} ESCAPE '\\' OR COALESCE(plan_name, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(business_justification, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(submitted_by_name, '') ILIKE ${p} ESCAPE '\\')`);
  }
  return { whereClause: conditions.join(' AND '), params };
}

export function normalizeAuditMeta(actor: QuotaRequestsActorContext): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const actorRole = actor.roleId?.trim() ?? '';
  if (!actorRole) throw new SuperadminUsageQuotaRequestsForbiddenException('USAGE.QUOTA_REQUESTS.ROLE_MISSING');
  const requestId = actor.requestId && UUID_REGEX.test(actor.requestId) ? actor.requestId : null;
  const ipCandidate = actor.ipAddress?.trim() || '';
  const ipAddress = ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

export function mapQuotaRequestsPgError(error: unknown, fallbackCode: string): never {
  if (
    error instanceof SuperadminUsageQuotaRequestsInternalException ||
    error instanceof SuperadminUsageQuotaRequestsValidationException ||
    error instanceof SuperadminUsageQuotaRequestsConflictException ||
    error instanceof SuperadminUsageQuotaRequestsForbiddenException
  ) {
    throw error;
  }
  const raw = error as { code?: unknown; driverError?: { code?: unknown } } | null;
  const code = typeof raw === 'object' && raw !== null ? String(raw.code ?? raw.driverError?.code ?? '') : '';
  if (code === '22P02') throw new SuperadminUsageQuotaRequestsValidationException('USAGE.QUOTA_REQUESTS.INVALID_INPUT_FORMAT');
  if (code === '23505') throw new SuperadminUsageQuotaRequestsConflictException('USAGE.QUOTA_REQUESTS.CONFLICT');
  if (code === '23503') throw new SuperadminUsageQuotaRequestsValidationException('USAGE.QUOTA_REQUESTS.INVALID_REFERENCE');
  throw new SuperadminUsageQuotaRequestsInternalException(fallbackCode);
}
