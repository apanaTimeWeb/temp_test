// RESPONSIBILITY: Focused transactional soft-delete and library-lookup helpers for backup-operations (keeps store repository within Rule 75 ceiling).
// FLOW: SuperadminBackupOperationsStoreRepository -> superadmin-backup-operations-schedule-queries.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import type { DataSource } from 'typeorm';

import { SuperadminBackupOperationsNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-exceptions/superadmin-backup-operations-exceptions.js';
import {
  type QueryRunnerExecutor,
  normalizeUuidOrNull,
  unwrapReturningRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-store-helpers.js';

export interface BackupLibraryOption {
  readonly id: string;
  readonly name: string;
  readonly code: string;
}

/** Lists active libraries from MASTER_DB for TENANT_SNAPSHOT selection (strictly 1:1 read-only lookup). */
export async function listBackupLibrariesAsync(ds: DataSource): Promise<BackupLibraryOption[]> {
  const rows = (await ds.query(
    `SELECT id::text AS id, name, COALESCE(code, '') AS code
     FROM public.libraries
     WHERE deleted_at IS NULL
     ORDER BY name ASC, id ASC
     LIMIT 200`,
  )) as Array<{ id: string; name: string; code: string }>;
  return rows.map((r) => ({ id: String(r.id), name: String(r.name), code: String(r.code ?? '') }));
}

/** Soft-deletes an active backup schedule atomically with audit_logs + outbox_events. */
export async function softDeleteScheduleAsync(
  ds: DataSource,
  scheduleId: string,
  actorId: string,
): Promise<{ id: string; deleted: true; deletedAt: string }> {
  const run = async (executor: QueryRunnerExecutor) => {
    const raw = await executor.query(
      `UPDATE public.superadmin_backup_operations_records
       SET deleted_at = NOW(), is_active = false, enabled = false, status = 'PAUSED', updated_at = NOW()
       WHERE id = $1::uuid AND kind = 'SCHEDULE' AND deleted_at IS NULL
       RETURNING id::text AS id, name`,
      [scheduleId],
    );
    const rows = unwrapReturningRows<{ id: string; name?: string | null }>(raw);
    const deleted = rows[0];
    if (!deleted) throw new SuperadminBackupOperationsNotFoundException(scheduleId);

    const deletedAt = new Date().toISOString();
    const actorUuid = normalizeUuidOrNull(actorId);
    const resourceUuid = normalizeUuidOrNull(deleted.id);
    await executor.query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, reason, detail, created_at)
       VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', 'BACKUP.SCHEDULE.DELETED', NOW(), 'SUCCESS', 'BACKUP_SCHEDULE', $3::text, $4, $5, NOW())`,
      [randomUUID(), actorUuid, deleted.id, `Deleted backup schedule ${deleted.name ?? deleted.id}`, JSON.stringify({ id: deleted.id, name: deleted.name ?? null, deletedAt })],
    );
    await executor.query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, 'BACKUP.SCHEDULE.DELETED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
      [randomUUID(), randomUUID(), resourceUuid ?? randomUUID(), JSON.stringify({ id: deleted.id, deletedAt })],
    );
    return { id: deleted.id, deleted: true as const, deletedAt };
  };
  if (typeof ds.transaction === 'function') {
    return ds.transaction(async (m) => run(m as unknown as QueryRunnerExecutor));
  }
  return run(ds as unknown as QueryRunnerExecutor);
}
