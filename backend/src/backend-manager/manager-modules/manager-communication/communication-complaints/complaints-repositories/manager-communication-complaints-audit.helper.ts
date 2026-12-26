// RESPONSIBILITY: Helper for redacted audit_logs and registered outbox_events persistence on complaint mutations (Rules 8A.1, 30, 50).
// FLOW: ManagerCommunicationComplaintsService -> complaints-audit.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { MANAGER_COMPLAINTS_OUTBOX_SCHEMA_VERSION } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';

import type { EntityManager } from 'typeorm';

/**
 * Persists a redacted audit_logs row and registered outbox_events row atomically inside the active transaction.
 * Caller must redact memberId/studentPhone when complaint is anonymous.
 */
export async function recordComplaintAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly actorId: string;
    readonly actorRole: string;
    readonly requestId: string;
    readonly operation: string;
    readonly eventType: string;
    readonly complaintId: string;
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
      $1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', 'admin_complaints', $5::text,
      $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
    )`,
    [
      randomUUID(),
      input.actorId,
      input.actorRole,
      input.operation,
      input.complaintId,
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
      input.complaintId,
      JSON.stringify({
        eventName: input.eventType,
        eventVersion: MANAGER_COMPLAINTS_OUTBOX_SCHEMA_VERSION,
        tenantScope: { libraryId: input.libraryId, branchId: input.branchId },
        aggregateId: input.complaintId,
        actorId: input.actorId,
        occurredAt: new Date().toISOString(),
        correlationId: input.requestId,
        libraryId: input.libraryId,
        branchId: input.branchId,
        complaintId: input.complaintId,
        ...input.newValue,
      }),
      MANAGER_COMPLAINTS_OUTBOX_SCHEMA_VERSION,
    ],
  );
}
