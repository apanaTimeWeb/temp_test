// RESPONSIBILITY: Leaf-local error sanitizer, envelope extractor, and rule normalizer for data_archive_retention API.
// FLOW: superadmin_data_archive_retention.api.ts -> SuperadminDataArchiveRetentionApiHelpers -> typed records

import { RetentionRuleResponseSchema } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/schemas/superadmin_data_archive_retention.schemas';
import type { RetentionRuleRecord } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/types/superadmin_data_archive_retention.types';

const UNSAFE_API_MSG_RE = /postgres|sql|syntax|stack|exception|at\s+\w+|econnrefused|timeout\s+of/i;

export function safeApiError(res: unknown, fallback: string): string {
  const msg = res && typeof res === 'object' ? (res as { message?: unknown }).message : undefined;
  return typeof msg === 'string' && msg.trim() && msg.trim().length <= 180 && !UNSAFE_API_MSG_RE.test(msg)
    ? msg.trim()
    : fallback;
}

export function assertNotExplicitFailure(res: unknown): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    throw new Error(safeApiError(res, 'Request failed'));
  }
}

export function extractPayloadObject(res: unknown): Record<string, unknown> | null {
  if (!res || typeof res !== 'object') return null;
  const rec = res as Record<string, unknown>;
  if ('success' in rec && rec.success === false) return null;
  if ('data' in rec && rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data)) {
    return rec.data as Record<string, unknown>;
  }
  return rec;
}

export function normalizeRetentionRule(raw: unknown): RetentionRuleRecord {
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
