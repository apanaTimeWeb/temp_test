// RESPONSIBILITY: Helper for redacted audit_logs and registered outbox_events persistence on asset maintenance mutations (Rules 8A.1, 30, 50).
// FLOW: ManagerAssetsMaintenanceService -> maintenance-audit.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { MANAGER_ASSETS_MAINTENANCE_OUTBOX_SCHEMA_VERSION } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';

import type { EntityManager } from 'typeorm';

/**
 * Persists a redacted audit_logs row and registered outbox_events row atomically inside the active transaction.
 */
export async function recordMaintenanceAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly actorId: string;
    readonly actorRole: string;
    readonly requestId: string;
    readonly operation: string;
    readonly eventType: string;
    readonly resourceType: 'manager_asset_maintenance_logs' | 'admin_expenses';
    readonly resourceId: string;
    readonly aggregateId: string;
    readonly oldValue: Readonly<Record<string, unknown>> | null;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly detail: string;
  },
): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
      id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id,
      request_id, library_id, old_value, new_value, detail
    ) VALUES (
      $1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', $5, $6::text,
      $7::uuid, $8::uuid, $9::jsonb, $10::jsonb, $11
    )`,
    [
      randomUUID(),
      input.actorId,
      input.actorRole,
      input.operation,
      input.resourceType,
      input.resourceId,
      input.requestId,
      input.libraryId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      JSON.stringify(input.newValue),
      input.detail,
    ],
  );

  await manager.query(
    `INSERT INTO public.outbox_events (
      id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
    ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, clock_timestamp(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      input.eventType,
      input.aggregateId,
      JSON.stringify({
        eventName: input.eventType,
        eventVersion: MANAGER_ASSETS_MAINTENANCE_OUTBOX_SCHEMA_VERSION,
        tenantScope: { libraryId: input.libraryId, branchId: input.branchId },
        aggregateId: input.aggregateId,
        occurredAt: new Date().toISOString(),
        correlationId: input.requestId,
        ...input.newValue,
      }),
      MANAGER_ASSETS_MAINTENANCE_OUTBOX_SCHEMA_VERSION,
    ],
  );
}
