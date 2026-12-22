// RESPONSIBILITY: Atomic audit_logs and registered outbox_events writer for group admissions.
// FLOW: ManagerMembersGroupAdmissionRepository -> manager-members-group-admission-audit.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerGroupActorContext } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-types/manager-members-group-admission.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toGrpUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export interface GroupOutboxEventItem {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export async function recordGroupAdmissionAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerGroupActorContext;
    readonly libraryId: string;
    readonly resourceId: string;
    readonly detail: string;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly outboxEvents: ReadonlyArray<GroupOutboxEventItem>;
  },
): Promise<void> {
  const actorId = toGrpUuidOrNull(input.actor.actorId);
  const requestId = toGrpUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, 'GROUP_ADMISSION_CREATED', NOW(), 'SUCCESS',
       'manager_admission_groups', $4::text, $5::uuid, $6::uuid, '{}'::jsonb, $7::jsonb, $8
     )`,
    [
      randomUUID(), actorId, input.actor.actorRole ?? null,
      input.resourceId, requestId, input.libraryId,
      JSON.stringify(input.newValue), input.detail.slice(0, 255),
    ],
  );

  for (const evt of input.outboxEvents) {
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version,
         available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
      [
        randomUUID(), randomUUID(), evt.eventType, evt.aggregateId,
        JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...evt.payload }),
      ],
    );
  }
}
