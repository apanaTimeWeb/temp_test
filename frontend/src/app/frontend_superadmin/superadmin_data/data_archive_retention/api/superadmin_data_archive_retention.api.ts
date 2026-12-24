// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api.ts
/** @file superadmin_data_archive_retention.api.ts - API client for Retention Policies, Sweeps, and Archive Catalog. */

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractArchiveRetentionArray } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/SuperadminDataArchiveRetentionEnvelope';
import {
  assertNotExplicitFailure,
  extractPayloadObject,
  normalizeRetentionRule,
  safeApiError,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/utils/SuperadminDataArchiveRetentionApiHelpers';
import { ARCHIVE_RETENTION_URLS } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/config/superadmin_data_archive_retention.url_config';
import {
  ArchiveOverviewResponseSchema,
  ArchivedRecordResponseSchema,
  CreateRetentionRuleSchema,
  UpdateRetentionRuleSchema,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/schemas/superadmin_data_archive_retention.schemas';
import type {
  ArchivalSweepResult,
  ArchiveRetentionOverview,
  ArchivedRecordItem,
  CreateRetentionRulePayload,
  RetentionRuleRecord,
  UpdateRetentionRulePayload,
} from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';

export { safeApiError };

export async function fetchArchiveOverview(): Promise<ArchiveRetentionOverview> {
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.OVERVIEW);
  assertNotExplicitFailure(res);
  const parsed = ArchiveOverviewResponseSchema.safeParse(extractPayloadObject(res) ?? {});
  if (!parsed.success) throw new Error('Invalid retention overview payload from server');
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
  if (items) return items.map(normalizeRetentionRule);
  const obj = extractPayloadObject(res);
  if (obj && 'id' in obj) return [normalizeRetentionRule(obj)];
  throw new Error('Unexpected response from retention rules endpoint');
}

export async function createRetentionRule(
  payload: CreateRetentionRulePayload,
  idempotencyKey?: string,
): Promise<RetentionRuleRecord> {
  const v = CreateRetentionRuleSchema.parse(payload);
  const key = idempotencyKey ?? createIdempotencyKey();
  const archiveDays = Math.min(3650, Math.max(30, v.retentionPeriodDays));
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.CREATE_RULE, {
    method: 'POST',
    idempotencyKey: key,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({
      entityType: v.entityType, description: v.description, retentionPeriodDays: archiveDays,
      postRetentionAction: v.postRetentionAction, targetStorageTier: v.targetStorageTier,
      autoPurgeSchedule: v.autoPurgeSchedule, isEnabled: v.isEnabled,
      archiveAfterDays: archiveDays, purgeAfterDays: Math.min(3650, Math.max(90, archiveDays * 2)),
      legalHoldEnabled: v.postRetentionAction === 'LEGAL_HOLD',
    }),
  });
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res);
  if (obj && 'id' in obj) return normalizeRetentionRule(obj);
  throw new Error('Failed to create retention rule');
}

export async function updateRetentionRule(
  payload: UpdateRetentionRulePayload,
  idempotencyKey?: string,
): Promise<RetentionRuleRecord> {
  const v = UpdateRetentionRuleSchema.parse(payload);
  const key = idempotencyKey ?? createIdempotencyKey();
  const archiveDays = Math.min(3650, Math.max(30, v.retentionPeriodDays));
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.UPDATE_RULE(v.ruleId), {
    method: 'PATCH',
    idempotencyKey: key,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({
      entityType: v.entityType, description: v.description, retentionPeriodDays: archiveDays,
      postRetentionAction: v.postRetentionAction, targetStorageTier: v.targetStorageTier,
      ...(v.autoPurgeSchedule ? { autoPurgeSchedule: v.autoPurgeSchedule } : {}),
      isEnabled: v.isEnabled, archiveAfterDays: archiveDays,
      purgeAfterDays: Math.min(3650, Math.max(90, archiveDays * 2)),
      legalHoldEnabled: v.postRetentionAction === 'LEGAL_HOLD',
    }),
  });
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res);
  if (obj && 'id' in obj) return normalizeRetentionRule(obj);
  throw new Error('Failed to update retention rule');
}

export async function runArchivalSweep(idempotencyKey?: string): Promise<ArchivalSweepResult> {
  const key = idempotencyKey ?? createIdempotencyKey();
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.RUN_SWEEP, {
    method: 'POST',
    idempotencyKey: key,
    headers: { 'Idempotency-Key': key },
  });
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res) ?? {};
  return {
    scannedRules: Number(obj.scannedRules ?? 0),
    archivedRecords: Number(obj.archivedRecords ?? 0),
    skippedLegalHold: Number(obj.skippedLegalHold ?? 0),
    executedAt: String(obj.executedAt ?? new Date().toISOString()),
  };
}

export async function fetchArchivedRecords(filters?: {
  entityType?: string;
  storageTier?: string;
}): Promise<ArchivedRecordItem[]> {
  const params = new URLSearchParams();
  if (filters?.entityType && filters.entityType !== 'ALL') params.set('entityType', filters.entityType);
  if (filters?.storageTier && filters.storageTier !== 'ALL') params.set('storageTier', filters.storageTier);
  const qs = params.toString();
  const res = await apiFetch<unknown>(`${ARCHIVE_RETENTION_URLS.ARCHIVE_RECORDS_LIST}${qs ? `?${qs}` : ''}`);
  assertNotExplicitFailure(res);
  const items = extractArchiveRetentionArray(res);
  if (!items) throw new Error('Unexpected response from archived records endpoint');
  return items.map((item) => {
    const parsed = ArchivedRecordResponseSchema.parse(item);
    return { ...parsed, recordIdentifier: parsed.recordIdentifier ?? parsed.id, originalCreatedAt: parsed.originalCreatedAt ?? parsed.archivedAt };
  });
}

export async function unarchiveRecord(id: string, idempotencyKey?: string): Promise<{ success: boolean; recordId: string }> {
  const key = idempotencyKey ?? createIdempotencyKey();
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.UNARCHIVE_RECORD(id), {
    method: 'POST', idempotencyKey: key, headers: { 'Idempotency-Key': key },
  });
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res);
  if (obj && ('recordId' in obj || 'success' in obj)) return { success: Boolean(obj.success ?? true), recordId: String(obj.recordId ?? id) };
  throw new Error('Failed to unarchive record');
}

export async function toggleLegalHold(
  id: string, reason: string, legalHold?: boolean, idempotencyKey?: string,
): Promise<{ success: boolean; recordId: string; isLegalHold: boolean }> {
  const key = idempotencyKey ?? createIdempotencyKey();
  const res = await apiFetch<unknown>(ARCHIVE_RETENTION_URLS.TOGGLE_LEGAL_HOLD(id), {
    method: 'POST', idempotencyKey: key,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ reason, ...(typeof legalHold === 'boolean' ? { legalHold } : {}) }),
  });
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res);
  if (obj && ('recordId' in obj || 'isLegalHold' in obj || 'legalHold' in obj)) {
    return { success: Boolean(obj.success ?? true), recordId: String(obj.recordId ?? id), isLegalHold: Boolean(obj.isLegalHold ?? obj.legalHold ?? false) };
  }
  throw new Error('Failed to update legal hold status');
}
