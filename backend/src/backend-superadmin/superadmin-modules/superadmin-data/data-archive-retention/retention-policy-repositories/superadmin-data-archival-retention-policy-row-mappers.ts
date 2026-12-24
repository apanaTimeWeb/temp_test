// RESPONSIBILITY: Pure row mappers for rule, action, and archive-record projections (Rule 75 split).
// FLOW: Read/Write Repositories -> row-mappers -> domain record views (zero SQL, zero fabricated dates)

import {
  type ArchiveRecordActionState,
  type ArchivedRecordItemView,
  type RetentionRuleRecord,
  toIsoOrNull,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read-helpers.js';

export function mapRuleRow(row: Record<string, unknown>): Partial<RetentionRuleRecord> {
  const idStr = typeof row.id === 'string' ? row.id : '';
  return {
    id: typeof row.rule_id === 'string' && row.rule_id ? row.rule_id : idStr.replace(/^rule:/, ''),
    ...(row.entity_type != null ? { entityType: String(row.entity_type) } : {}),
    ...(row.description != null ? { description: String(row.description) } : {}),
    ...(row.retention_period_days != null ? { retentionPeriodDays: Number(row.retention_period_days) } : {}),
    ...(row.post_retention_action != null ? { postRetentionAction: String(row.post_retention_action) } : {}),
    ...(row.target_storage_tier != null ? { targetStorageTier: String(row.target_storage_tier) } : {}),
    ...(row.is_enabled != null ? { isEnabled: Boolean(row.is_enabled) } : {}),
    ...(row.legal_hold_count != null ? { legalHoldCount: Number(row.legal_hold_count) } : {}),
    ...(row.auto_purge_schedule != null ? { autoPurgeSchedule: String(row.auto_purge_schedule) } : {}),
    lastRunAt: toIsoOrNull(row.last_run_at as Date | string | null | undefined),
    nextRunAt: toIsoOrNull(row.next_run_at as Date | string | null | undefined),
    archiveAfterDays: Number(row.archive_after_days ?? 365),
    purgeAfterDays: Number(row.purge_after_days ?? 1095),
    legalHoldEnabled: Boolean(row.legal_hold_enabled),
    updatedAt: toIsoOrNull(row.updated_at as Date | string | null | undefined),
  };
}

export function mapCanonicalRuleRow(row: Record<string, unknown>): Partial<RetentionRuleRecord> {
  return {
    id: String(row.id),
    entityType: String(row.entity_type),
    description: row.description != null ? String(row.description) : '',
    retentionPeriodDays: Number(row.retention_period_days ?? 365),
    postRetentionAction: row.post_retention_action != null ? String(row.post_retention_action) : 'ARCHIVE_TO_COLD_STORAGE',
    targetStorageTier: row.target_storage_tier != null ? String(row.target_storage_tier) : 'COLD_GLACIER_VAULT',
    isEnabled: Boolean(row.is_enabled),
    autoPurgeSchedule: row.auto_purge_schedule != null ? String(row.auto_purge_schedule) : 'MONTHLY',
    lastRunAt: toIsoOrNull(row.last_run_at as Date | string | null | undefined),
    nextRunAt: toIsoOrNull(row.next_run_at as Date | string | null | undefined),
    updatedAt: toIsoOrNull(row.updated_at as Date | string | null | undefined),
  };
}

export function mapRecordActionRow(row: Record<string, unknown>): ArchiveRecordActionState {
  return {
    recordId: String(row.record_id ?? ''),
    ...(row.status != null ? { status: String(row.status) } : {}),
    ...(row.legal_hold != null ? { legalHold: Boolean(row.legal_hold) } : {}),
    ...(row.reason != null ? { reason: String(row.reason) } : {}),
    updatedAt: toIsoOrNull(row.updated_at as Date | string | null | undefined),
    actorId: row.actor_id != null ? String(row.actor_id) : '',
  };
}

export function mapArchiveRecordRow(row: Record<string, unknown>): ArchivedRecordItemView {
  const archivedIso = toIsoOrNull(row.archived_at as Date | string | null | undefined) ?? '';
  const purgeIso = toIsoOrNull(row.purge_eligible_at as Date | string | null | undefined);
  const originalIso = toIsoOrNull(row.original_created_at as Date | string | null | undefined) ?? archivedIso;
  return {
    id: String(row.id),
    entityType: String(row.entity_type ?? ''),
    tenantId: row.tenant_id != null ? String(row.tenant_id) : '',
    tenantName: row.tenant_name != null ? String(row.tenant_name) : 'Platform',
    recordIdentifier: String(row.record_identifier ?? row.id),
    summary: row.summary != null ? String(row.summary) : '',
    sourceTable: String(row.entity_type ?? ''),
    recordCount: 1,
    sizeBytes: Number(row.size_bytes ?? 0),
    storageTier: String(row.storage_tier ?? ''),
    archivedAt: archivedIso,
    originalCreatedAt: originalIso,
    purgeScheduledAt: purgeIso,
    expiresAt: purgeIso,
    isLegalHold: Boolean(row.is_legal_hold),
    status: String(row.status ?? 'ARCHIVED'),
  };
}

export function getPgErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const direct = (error as { code?: unknown }).code;
  if (typeof direct === 'string') return direct;
  const driver = (error as { driverError?: { code?: unknown } }).driverError?.code;
  return typeof driver === 'string' ? driver : undefined;
}

export function unwrapReturningRows(raw: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(raw)) return [];
  if (raw.length === 2 && Array.isArray(raw[0]) && typeof raw[1] === 'number') {
    return raw[0] as Array<Record<string, unknown>>;
  }
  return raw as Array<Record<string, unknown>>;
}
