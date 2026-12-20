// RESPONSIBILITY: Shared types, SQL column constants, and pure row helpers for data-archival-retention-policy repositories.
// FLOW: Read/Write Repositories -> read-helpers -> typed records (zero SQL, zero fabricated dates)

export interface RetentionPolicyRecord {
  readonly archiveAfterDays: number;
  readonly purgeAfterDays: number;
  readonly legalHoldEnabled: boolean;
  readonly updatedAt: string | null;
}

export interface RetentionRuleRecord {
  readonly id: string;
  readonly entityType?: string;
  readonly description?: string;
  readonly retentionPeriodDays?: number;
  readonly postRetentionAction?: string;
  readonly targetStorageTier?: string;
  readonly isEnabled?: boolean;
  readonly legalHoldCount?: number;
  readonly autoPurgeSchedule?: string;
  readonly lastRunAt?: string | null;
  readonly nextRunAt?: string | null;
  readonly archiveAfterDays: number;
  readonly purgeAfterDays: number;
  readonly legalHoldEnabled: boolean;
  readonly updatedAt: string | null;
}

export interface ArchiveRecordActionState {
  readonly recordId: string;
  readonly status?: string;
  readonly legalHold?: boolean;
  readonly reason?: string;
  readonly updatedAt: string | null;
  readonly actorId: string;
}

export interface ArchivedRecordItemView {
  readonly id: string;
  readonly entityType: string;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly recordIdentifier: string;
  readonly summary: string;
  readonly sourceTable: string;
  readonly recordCount: number;
  readonly sizeBytes: number;
  readonly storageTier: string;
  readonly archivedAt: string;
  readonly originalCreatedAt: string;
  readonly purgeScheduledAt: string | null;
  readonly expiresAt: string | null;
  readonly isLegalHold: boolean;
  readonly status: string;
}

export interface OverviewStatsRecord {
  readonly totalArchivedCount: number;
  readonly totalArchivedRecords: number;
  readonly totalColdStorageBytes: number;
  readonly activeRetentionRulesCount: number;
  readonly activeLegalHoldsCount: number;
}

export type QueryRunnerExecutor = { query: (sql: string, params?: unknown[]) => Promise<unknown[]> };

export const POLICY_SELECT_COLUMNS = 'archive_after_days, purge_after_days, legal_hold_enabled, updated_at';
export const RULE_SELECT_COLUMNS =
  'id, rule_id, entity_type, description, retention_period_days, post_retention_action, target_storage_tier, is_enabled, legal_hold_count, auto_purge_schedule, last_run_at, next_run_at, archive_after_days, purge_after_days, legal_hold_enabled, updated_at';
export const RECORD_ACTION_SELECT_COLUMNS = 'record_id, status, legal_hold, reason, updated_at, actor_id';
export const DEFAULT_POLICY: RetentionPolicyRecord = { archiveAfterDays: 365, purgeAfterDays: 1095, legalHoldEnabled: false, updatedAt: null };
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeUuidOrNull(value?: string | null): string | null {
  return value && UUID_REGEX.test(value.trim()) ? value.trim() : null;
}

export function toIsoOrNull(value: Date | string | null | undefined): string | null {
  if (value == null) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  const str = String(value).trim();
  if (!str) return null;
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? str : parsed.toISOString();
}

export function mapPolicyRow(row: Record<string, unknown>): RetentionPolicyRecord {
  return {
    archiveAfterDays: Number(row.archive_after_days ?? 365),
    purgeAfterDays: Number(row.purge_after_days ?? 1095),
    legalHoldEnabled: Boolean(row.legal_hold_enabled),
    updatedAt: toIsoOrNull(row.updated_at as Date | string | null | undefined),
  };
}

export function hydrateRule(raw: Partial<RetentionRuleRecord>, fallbackHoldCount = 0): RetentionRuleRecord {
  const retentionPeriodDays = Number(raw.retentionPeriodDays ?? raw.archiveAfterDays ?? 365);
  const archiveAfterDays = Number(raw.archiveAfterDays ?? retentionPeriodDays);
  const purgeAfterDays = Number(raw.purgeAfterDays ?? Math.min(3650, Math.max(90, archiveAfterDays * 2)));
  const legalHoldEnabled = typeof raw.legalHoldEnabled === 'boolean' ? raw.legalHoldEnabled : raw.postRetentionAction === 'LEGAL_HOLD';
  const isEnabled = typeof raw.isEnabled === 'boolean' ? raw.isEnabled : !legalHoldEnabled;
  return {
    id: String(raw.id ?? ''),
    entityType: String(raw.entityType ?? 'SECURITY_AUDIT_TRAILS'),
    description: String(raw.description ?? 'Automated retention & archival rule'),
    retentionPeriodDays,
    postRetentionAction: String(raw.postRetentionAction ?? (legalHoldEnabled ? 'LEGAL_HOLD' : 'ARCHIVE_TO_COLD_STORAGE')),
    targetStorageTier: String(raw.targetStorageTier ?? 'COLD_GLACIER_VAULT'),
    isEnabled,
    legalHoldCount: Number(raw.legalHoldCount ?? fallbackHoldCount),
    autoPurgeSchedule: String(raw.autoPurgeSchedule ?? 'MONTHLY'),
    lastRunAt: toIsoOrNull(rowOrNull(raw.lastRunAt)),
    nextRunAt: toIsoOrNull(rowOrNull(raw.nextRunAt)),
    archiveAfterDays,
    purgeAfterDays,
    legalHoldEnabled,
    updatedAt: toIsoOrNull(rowOrNull(raw.updatedAt)),
  };
}
function rowOrNull(value: string | null | undefined): string | null { return value ?? null; }
