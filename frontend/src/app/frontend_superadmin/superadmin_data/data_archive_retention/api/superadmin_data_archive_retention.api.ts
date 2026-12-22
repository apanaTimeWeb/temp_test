// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api.ts
/**
 * @file superadmin_data_archive_retention.api.ts
 * @description API client for Retention Policies (Feature 8) and Data Archive Catalog (Feature 7).
 */

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractArchiveRetentionArray } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/SuperadminDataArchiveRetentionEnvelope';
import { ARCHIVE_RETENTION_URLS } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/config/superadmin_data_archive_retention.url_config';
import {
  ArchiveOverviewResponseSchema,
  ArchivedRecordResponseSchema,
  RetentionRuleResponseSchema,
  UpdateRetentionRuleSchema,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/schemas/superadmin_data_archive_retention.schemas';
import type {
  ArchiveRetentionOverview,
  RetentionRuleRecord,
  ArchivedRecordItem,
  UpdateRetentionRulePayload,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';

const UNSAFE_API_MSG_RE = /postgres|sql|syntax|stack|exception|at\s+\w+|econnrefused|timeout\s+of/i;
function safeApiError(res: unknown, fallback: string): string {
  const msg = res && typeof res === 'object' ? (res as { message?: unknown }).message : undefined;
  return typeof msg === 'string' && msg.trim() && msg.trim().length <= 180 && !UNSAFE_API_MSG_RE.test(msg) ? msg.trim() : fallback;
}

function assertNotExplicitFailure(res: unknown): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    throw new Error(safeApiError(res, 'Request failed'));
  }
}

function extractPayloadObject(res: unknown): Record<string, unknown> | null {
  if (!res || typeof res !== 'object') return null;
  const rec = res as Record<string, unknown>;
  if ('success' in rec && rec.success === false) return null;
  if ('data' in rec && rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data)) {
    return rec.data as Record<string, unknown>;
  }
  return rec;
}

function normalizeRule(raw: unknown): RetentionRuleRecord {
  const parsed = RetentionRuleResponseSchema.parse(raw);
  const days = parsed.retentionPeriodDays ?? parsed.archiveAfterDays ?? 365;
  return {
    id: parsed.id,
    entityType: parsed.entityType,
    description: parsed.description,
    retentionPeriodDays: days,
    postRetentionAction: parsed.postRetentionAction,
    targetStorageTier: parsed.targetStorageTier,
    isEnabled: parsed.isEnabled ?? !(parsed.legalHoldEnabled ?? false),
    legalHoldCount: parsed.legalHoldCount,
    autoPurgeSchedule: parsed.autoPurgeSchedule,
    lastRunAt: parsed.lastRunAt,
    nextRunAt: parsed.nextRunAt,
  };
}

export async function fetchArchiveOverview(): Promise<ArchiveRetentionOverview> {
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.OVERVIEW);
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res);
  const parsed = ArchiveOverviewResponseSchema.safeParse(obj ?? {});
  if (!parsed.success) {
    throw new Error('Invalid retention overview payload from server');
  }
  const d = parsed.data;
  return {
    totalArchivedRecords: d.totalArchivedRecords ?? d.totalArchivedCount ?? 0,
    totalColdStorageBytes: d.totalColdStorageBytes,
    activeRetentionRulesCount: d.activeRetentionRulesCount,
    activeLegalHoldsCount: d.activeLegalHoldsCount || (d.legalHoldEnabled ? 1 : 0),
  };
}

export async function fetchRetentionRules(): Promise<RetentionRuleRecord[]> {
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.RULES_LIST);
  assertNotExplicitFailure(res);
  const items = extractArchiveRetentionArray(res);
  if (items) return items.map(normalizeRule);
  const obj = extractPayloadObject(res);
  if (obj && 'id' in obj) return [normalizeRule(obj)];
  throw new Error('Unexpected response from retention rules endpoint');
}

export async function updateRetentionRule(
  payload: UpdateRetentionRulePayload,
  idempotencyKey?: string,
): Promise<RetentionRuleRecord> {
  const validated = UpdateRetentionRuleSchema.parse(payload);
  const key = idempotencyKey ?? createIdempotencyKey();
  const archiveDays = Math.min(3650, Math.max(30, validated.retentionPeriodDays));
  const purgeDays = Math.min(3650, Math.max(90, archiveDays * 2));
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.UPDATE_RULE(validated.ruleId), {
    method: 'PATCH',
    idempotencyKey: key,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    },
    body: JSON.stringify({
      entityType: validated.entityType,
      description: validated.description,
      retentionPeriodDays: archiveDays,
      postRetentionAction: validated.postRetentionAction,
      targetStorageTier: validated.targetStorageTier,
      isEnabled: validated.isEnabled,
      archiveAfterDays: archiveDays,
      purgeAfterDays: purgeDays,
      legalHoldEnabled: validated.postRetentionAction === 'LEGAL_HOLD',
    }),
  });
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res);
  if (obj && 'id' in obj) return normalizeRule(obj);
  throw new Error('Failed to update retention rule');
}

export async function fetchArchivedRecords(filters?: {
  entityType?: string;
  storageTier?: string;
  isLegalHold?: boolean;
}): Promise<ArchivedRecordItem[]> {
  const searchParams = new URLSearchParams();
  if (filters?.entityType && filters.entityType !== 'ALL') searchParams.set('entityType', filters.entityType);
  if (filters?.storageTier && filters.storageTier !== 'ALL') searchParams.set('storageTier', filters.storageTier);
  const qs = searchParams.toString();
  const endpoint = `${ARCHIVE_RETENTION_URLS.ARCHIVE_RECORDS_LIST}${qs ? `?${qs}` : ''}`;

  const res = await apiFetch<unknown>(endpoint);
  assertNotExplicitFailure(res);
  const items = extractArchiveRetentionArray(res);
  if (!items) throw new Error('Unexpected response from archived records endpoint');
  return items.map((item) => {
    const parsed = ArchivedRecordResponseSchema.parse(item);
    return {
      ...parsed,
      recordIdentifier: parsed.recordIdentifier ?? parsed.id,
      originalCreatedAt: parsed.originalCreatedAt ?? parsed.archivedAt,
    };
  });
}

export async function unarchiveRecord(
  id: string,
  idempotencyKey?: string,
): Promise<{ success: boolean; recordId: string }> {
  const key = idempotencyKey ?? createIdempotencyKey();
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.UNARCHIVE_RECORD(id), {
    method: 'POST',
    idempotencyKey: key,
    headers: {
      'Idempotency-Key': key,
    },
  });
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res);
  if (obj && ('recordId' in obj || 'success' in obj)) {
    return {
      success: Boolean(obj.success ?? true),
      recordId: String(obj.recordId ?? id),
    };
  }
  throw new Error('Failed to unarchive record');
}

export async function toggleLegalHold(
  id: string,
  reason: string,
  legalHold?: boolean,
  idempotencyKey?: string,
): Promise<{ success: boolean; recordId: string; isLegalHold: boolean }> {
  const key = idempotencyKey ?? createIdempotencyKey();
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.TOGGLE_LEGAL_HOLD(id), {
    method: 'POST',
    idempotencyKey: key,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    },
    body: JSON.stringify({
      reason,
      ...(typeof legalHold === 'boolean' ? { legalHold } : {}),
    }),
  });
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res);
  if (obj && ('recordId' in obj || 'isLegalHold' in obj || 'legalHold' in obj)) {
    return {
      success: Boolean(obj.success ?? true),
      recordId: String(obj.recordId ?? id),
      isLegalHold: Boolean(obj.isLegalHold ?? obj.legalHold ?? false),
    };
  }
  throw new Error('Failed to update legal hold status');
}
