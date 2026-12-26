// RESPONSIBILITY: Shared SQL helpers for template projection, phone masking, audit logs, and outbox events.
// FLOW: repositories -> manager-communication-whatsapp-templates-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import type { EntityManager } from 'typeorm';
import type { ManagerWhatsappTemplatesActorContext } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const WHATSAPP_TEMPLATE_SELECT_COLUMNS = `
  id,
  template_key AS "templateKey",
  title,
  category,
  icon,
  body,
  trigger_event AS "triggerEvent",
  dispatch_mode::text AS "dispatchMode",
  revision
`;

export function unwrapReturningRows<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  return (Array.isArray(raw[0]) ? raw[0] : raw) as T[];
}

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export function maskPhoneForAudit(phone: string): string {
  const digits = phone.trim();
  if (/^\*{2,}\d{4}$/.test(digits)) return digits;
  if (digits.length <= 4) return '****';
  return `${'*'.repeat(Math.max(2, digits.length - 4))}${digits.slice(-4)}`;
}

/**
 * Records a redacted audit entry and registered outbox event in the caller transaction.
 */
export async function recordTemplateAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerWhatsappTemplatesActorContext;
    readonly libraryId: string;
    readonly resourceType: 'admin_whatsapp_template' | 'admin_whatsapp_templates' | 'admin_whatsapp_logs';
    readonly resourceId: string;
    readonly aggregateId: string;
    readonly operation: string;
    readonly eventType: string;
    readonly detail: string;
    readonly oldValue?: Readonly<Record<string, unknown>> | null;
    readonly newValue?: Readonly<Record<string, unknown>> | null;
    readonly payload: Readonly<Record<string, unknown>>;
  },
): Promise<void> {
  const actorId = toUuidOrNull(input.actor.actorId);
  const requestId = toUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       $5, $6::text, $7::uuid, $8::uuid, $9::jsonb, $10::jsonb, $11
     )`,
    [
      randomUUID(),
      actorId,
      input.actor.actorRole ?? null,
      input.operation,
      input.resourceType,
      input.resourceId,
      requestId,
      input.libraryId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      input.newValue ? JSON.stringify(input.newValue) : null,
      input.detail,
    ],
  );

  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version,
       available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      input.eventType,
      input.aggregateId,
      JSON.stringify({ libraryId: input.libraryId, actorId, requestId, ...input.payload }),
    ],
  );
}
