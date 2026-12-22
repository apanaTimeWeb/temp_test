// RESPONSIBILITY: Helper for redacted audit_logs and registered outbox_events persistence on asset register mutations (Rules 8A.1, 30, 50).
// FLOW: ManagerAssetsRegisterService -> register-audit.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { MANAGER_ASSETS_REGISTER_OUTBOX_SCHEMA_VERSION } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';

import type { EntityManager } from 'typeorm';

/**
 * Persists a redacted audit_logs row and registered outbox_events row atomically inside the active transaction.
 */
export async function recordAssetRegisterAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly actorId: string;
    readonly actorRole: string;
    readonly requestId: string;
    readonly operation: string;
    readonly eventType: string;
    readonly assetId: string;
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
      $1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', 'admin_assets', $5::text,
      $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
    )`,
    [
      randomUUID(),
      input.actorId,
      input.actorRole,
      input.operation,
      input.assetId,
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
      input.assetId,
      JSON.stringify({
        eventName: input.eventType,
        eventVersion: MANAGER_ASSETS_REGISTER_OUTBOX_SCHEMA_VERSION,
        tenantScope: { libraryId: input.libraryId, branchId: input.branchId },
        aggregateId: input.assetId,
        occurredAt: new Date().toISOString(),
        correlationId: input.requestId,
        ...input.newValue,
      }),
      MANAGER_ASSETS_REGISTER_OUTBOX_SCHEMA_VERSION,
    ],
  );
}
