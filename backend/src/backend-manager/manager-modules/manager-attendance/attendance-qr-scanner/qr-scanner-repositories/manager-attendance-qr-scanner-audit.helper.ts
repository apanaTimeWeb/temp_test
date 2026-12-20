// RESPONSIBILITY: Helper for redacted audit_logs persistence on QR check-in/check-out mutations (Rules 8A.1, 30, 50).
// FLOW: ManagerAttendanceQrScannerService -> qr-scanner-audit.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';

/**
 * Persists a redacted audit_logs row inside the active transaction.
 * Note: manager.attendance.qr.* events are not yet registered in src/core/event-registry.constants.ts,
 * so no unregistered event is emitted to public.outbox_events.
 */
export async function recordQrScanAudit(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly actorId: string;
    readonly actorRole: string;
    readonly requestId: string;
    readonly operation: 'QR_CHECK_IN' | 'QR_CHECK_OUT';
    readonly resourceId: string;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly detail: string;
  },
): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
      id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id,
      request_id, library_id, old_value, new_value, detail
    ) VALUES (
      $1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', 'manager_member_attendances', $5::text,
      $6::uuid, $7::uuid, NULL, $8::jsonb, $9
    )`,
    [
      randomUUID(),
      input.actorId,
      input.actorRole,
      input.operation,
      input.resourceId,
      input.requestId,
      input.libraryId,
      JSON.stringify(input.newValue),
      input.detail,
    ],
  );
}
