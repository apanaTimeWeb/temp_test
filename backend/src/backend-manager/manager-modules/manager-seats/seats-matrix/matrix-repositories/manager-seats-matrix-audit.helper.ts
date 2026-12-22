// RESPONSIBILITY: Tenant business-date resolver and atomic audit_logs/outbox writer for seats-matrix.
// FLOW: ManagerSeatsMatrixRepositoryBase | ManagerSeatsMatrixRepository -> PostgreSQL (libraries, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { MANAGER_SEATS_MATRIX_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import { toMatUuidOrNull } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerSeatsMatrixActorContext,
  ManagerSeatsMatrixOutboxEventItem,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

function formatBusinessDate(timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: MANAGER_SEATS_MATRIX_DEFAULT_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }
}

export async function resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
  const rows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(timezone), ''), $2) AS tz
       FROM public.libraries
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, MANAGER_SEATS_MATRIX_DEFAULT_TIMEZONE],
  )) as Array<{ tz: string }>;
  const tz = rows[0]?.tz?.trim() || MANAGER_SEATS_MATRIX_DEFAULT_TIMEZONE;
  return formatBusinessDate(tz);
}

export async function recordSeatMatrixAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerSeatsMatrixActorContext;
    readonly libraryId: string;
    readonly operation: string;
    readonly resourceId: string;
    readonly detail: string;
    readonly oldValue: Readonly<Record<string, unknown>>;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly outboxEvents: ReadonlyArray<ManagerSeatsMatrixOutboxEventItem>;
  },
): Promise<void> {
  const actorId = toMatUuidOrNull(input.actor.actorId);
  const requestId = toMatUuidOrNull(input.actor.requestId);
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       'admin_seats', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
     )`,
    [
      randomUUID(),
      actorId,
      input.actor.actorRole ?? null,
      input.operation,
      input.resourceId,
      requestId,
      input.libraryId,
      JSON.stringify(input.oldValue),
      JSON.stringify(input.newValue),
      input.detail.slice(0, 255),
    ],
  );
  for (const evt of input.outboxEvents) {
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version,
         available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(),
        randomUUID(),
        evt.eventType,
        evt.aggregateId,
        JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...evt.payload }),
      ],
    );
  }
}
