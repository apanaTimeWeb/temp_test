// RESPONSIBILITY: Pure SQL/mapping/error helpers for usage-overview search repository.
// FLOW: SuperadminUsageOverviewSearchRepository -> superadmin-usage-overview-search.helpers.ts

import {
  SuperadminUsageOverviewInternalException,
  SuperadminUsageOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import type {
  LibraryUsageRecord,
  UsageOverviewListQueryFilters,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export const METRIC_COLUMNS = [
  'branch_usage', 'admin_usage', 'staff_usage', 'member_usage',
  'storage_usage', 'sms_usage', 'whatsapp_usage', 'email_usage',
  'api_usage', 'export_usage', 'backup_usage', 'file_upload_usage',
] as const;

export const USAGE_SELECT_COLUMNS =
  'id, name, plan_name, plan_id, overage_policy, has_pending_request, pending_request_note, branch_usage, admin_usage, staff_usage, member_usage, storage_usage, sms_usage, whatsapp_usage, email_usage, api_usage, export_usage, backup_usage, file_upload_usage';

export interface UsageOverviewRow {
  readonly id: string;
  readonly name: string;
  readonly plan_name: string;
  readonly plan_id: string;
  readonly overage_policy: LibraryUsageRecord['overagePolicy'];
  readonly has_pending_request: boolean;
  readonly pending_request_note: string | null;
  readonly branch_usage: LibraryUsageRecord['branchUsage'];
  readonly admin_usage: LibraryUsageRecord['adminUsage'];
  readonly staff_usage: LibraryUsageRecord['staffUsage'];
  readonly member_usage: LibraryUsageRecord['memberUsage'];
  readonly storage_usage: LibraryUsageRecord['storageUsage'];
  readonly sms_usage: LibraryUsageRecord['smsUsage'];
  readonly whatsapp_usage: LibraryUsageRecord['whatsappUsage'];
  readonly email_usage: LibraryUsageRecord['emailUsage'];
  readonly api_usage: LibraryUsageRecord['apiUsage'];
  readonly export_usage: LibraryUsageRecord['exportUsage'];
  readonly backup_usage: LibraryUsageRecord['backupUsage'];
  readonly file_upload_usage: LibraryUsageRecord['fileUploadUsage'];
}

export function escapeUsageLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function mapUsageRow(row: UsageOverviewRow): LibraryUsageRecord {
  return {
    id: row.id,
    name: row.name,
    planName: row.plan_name,
    planId: row.plan_id,
    overagePolicy: row.overage_policy,
    hasPendingRequest: Boolean(row.has_pending_request),
    ...(row.pending_request_note ? { pendingRequestNote: row.pending_request_note } : {}),
    branchUsage: row.branch_usage,
    adminUsage: row.admin_usage,
    staffUsage: row.staff_usage,
    memberUsage: row.member_usage,
    storageUsage: row.storage_usage,
    smsUsage: row.sms_usage,
    whatsappUsage: row.whatsapp_usage,
    emailUsage: row.email_usage,
    apiUsage: row.api_usage,
    exportUsage: row.export_usage,
    backupUsage: row.backup_usage,
    fileUploadUsage: row.file_upload_usage,
  };
}

export function buildUsageFilterClause(filters: UsageOverviewListQueryFilters): {
  whereClause: string;
  params: unknown[];
} {
  const conditions: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];

  const search = filters.search?.trim();
  if (search) {
    params.push(`%${escapeUsageLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(`(id ILIKE ${p} ESCAPE '\\' OR name ILIKE ${p} ESCAPE '\\' OR plan_name ILIKE ${p} ESCAPE '\\')`);
  }
  const planTier = filters.planTier?.trim();
  if (planTier && planTier.toUpperCase() !== 'ALL') {
    params.push(`%${escapeUsageLikePattern(planTier)}%`);
    conditions.push(`plan_name ILIKE $${params.length} ESCAPE '\\'`);
  }
  const policy = filters.overagePolicy?.trim();
  if (policy && policy !== 'ALL') {
    params.push(policy);
    conditions.push(`overage_policy = $${params.length}`);
  }
  if (typeof filters.hasPendingRequest === 'boolean') {
    params.push(filters.hasPendingRequest);
    conditions.push(`has_pending_request = $${params.length}`);
  }
  const severity = filters.severity?.trim();
  if (severity && severity !== 'ALL') {
    params.push(severity);
    const p = `$${params.length}`;
    const checks = METRIC_COLUMNS.map((col) => `COALESCE(${col}->>'status', '') = ${p}`).join(' OR ');
    conditions.push(`(${checks})`);
  }
  return { whereClause: conditions.join(' AND '), params };
}

export function mapUsagePgError(err: unknown): never {
  if (err instanceof SuperadminUsageOverviewInternalException || err instanceof SuperadminUsageOverviewValidationException) {
    throw err;
  }
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  const code = obj?.code ?? obj?.driverError?.code;
  if (code === '22P02') {
    throw new SuperadminUsageOverviewValidationException('USAGE.OVERVIEW.INVALID_IDENTIFIER');
  }
  throw new SuperadminUsageOverviewInternalException('USAGE.OVERVIEW.QUERY_FAILED');
}

export function formatSafeValidationCode(prefix: string, issues: ReadonlyArray<{ path: PropertyKey[] }>): string {
  const fields = Array.from(
    new Set(issues.map((i) => i.path.map(String).join('.')).filter((n) => /^[a-zA-Z0-9_.]+$/.test(n))),
  );
  return fields.length > 0 ? `${prefix}:${fields.join(',')}` : prefix;
}
