// RESPONSIBILITY: Shared SQL projections, atomic audit_logs, and registered outbox helper for enquiries.
// FLOW: repositories -> manager-members-enquiries-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerEnquiryActorContext } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-types/manager-members-enquiries.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ENQUIRY_SELECT_SQL = `
  id, branch_id, name, phone, preferred_shift, source, handled_by,
  status, lost_reason, notes, enquiry_date::text AS enquiry_date,
  converted_member_id, created_at::text AS created_at
`;

export const FOLLOW_UP_SELECT_SQL = `
  id, enquiry_id, follow_up_date::text AS follow_up_date,
  COALESCE(TO_CHAR(created_at, 'HH12:MI AM'), '-') AS time_label,
  by_staff_name, remark
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export interface EnquiryAuditOutboxInput {
  readonly actor: ManagerEnquiryActorContext;
  readonly libraryId: string;
  readonly resourceId: string;
  readonly operation:
    | 'ENQUIRY_CREATED'
    | 'ENQUIRY_FOLLOW_UP_ADDED'
    | 'ENQUIRY_STATUS_UPDATED'
    | 'ENQUIRY_DELETED';
  readonly detail: string;
  readonly oldValue: Readonly<Record<string, unknown>>;
  readonly newValue: Readonly<Record<string, unknown>>;
  readonly outboxEvents: ReadonlyArray<
    Readonly<{
      eventType: string;
      aggregateId: string;
      payload: Readonly<Record<string, unknown>>;
    }>
  >;
}

export async function recordEnquiryAuditAndOutbox(
  manager: EntityManager,
  input: EnquiryAuditOutboxInput,
): Promise<void> {
  const actorId = toUuidOrNull(input.actor.actorId);
  const requestId = toUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       'admin_enquiries', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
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
