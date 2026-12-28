// RESPONSIBILITY: Non-destructive retention archival sweep executor for data-archival-retention-policy (Rule 75 split).
// FLOW: SuperadminDataArchivalRetentionPolicyWriteRepository -> sweep.helper.ts -> PostgreSQL

import type { QueryRunnerExecutor } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read-helpers.js';

export interface ArchivalSweepResult {
  readonly scannedRules: number;
  readonly archivedRecords: number;
  readonly eligibleRecords: number;
  readonly skippedLegalHold: number;
  readonly mode: 'NON_DESTRUCTIVE_EVALUATION';
  readonly executedAt: string;
}

export async function executeArchivalSweepAsync(executor: QueryRunnerExecutor): Promise<ArchivalSweepResult> {
  const executedAt = new Date().toISOString();
  const rules = (await executor.query(
    `SELECT id, entity_type, retention_period_days, archive_after_days
     FROM public.superadmin_data_archival_policies_records
     WHERE deleted_at IS NULL AND id LIKE 'rule:%' AND COALESCE(is_enabled, true) = true LIMIT 100`,
  )) as Array<{ id: string; entity_type?: string; retention_period_days?: number; archive_after_days?: number }>;
  const holds = (await executor.query(
    `SELECT COUNT(*)::int AS cnt FROM public.superadmin_data_archival_policies_records
     WHERE deleted_at IS NULL AND id LIKE 'record:%' AND legal_hold = true`,
  )) as Array<{ cnt?: number }>;
  let eligibleRecords = 0;
  for (const rule of rules) {
    const days = Math.max(30, Number(rule.archive_after_days ?? rule.retention_period_days ?? 365));
    await executor.query(
      `UPDATE public.superadmin_data_archival_policies_records SET last_run_at = $2, updated_at = NOW() WHERE id = $1`,
      [rule.id, executedAt],
    );
    if (rule.entity_type === 'SECURITY_AUDIT_TRAILS') {
      const oldLogs = (await executor.query(
        `SELECT COUNT(*)::int AS cnt FROM public.audit_logs WHERE occurred_at < NOW() - ($1::int * INTERVAL '1 day')`,
        [days],
      )) as Array<{ cnt?: number }>;
      eligibleRecords += Number(oldLogs[0]?.cnt ?? 0);
    }
  }
  return {
    scannedRules: rules.length,
    archivedRecords: 0,
    eligibleRecords,
    skippedLegalHold: Number(holds[0]?.cnt ?? 0),
    mode: 'NON_DESTRUCTIVE_EVALUATION',
    executedAt,
  };
}
