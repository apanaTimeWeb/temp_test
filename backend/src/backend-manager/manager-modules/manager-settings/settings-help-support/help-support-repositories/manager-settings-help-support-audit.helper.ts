// RESPONSIBILITY: Tenant business-date resolver and atomic audit_logs/outbox writer for help & support.
// FLOW: ManagerSettingsHelpSupportRepository -> PostgreSQL (libraries, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import {
  MANAGER_HELP_SUPPORT_DEFAULT_TIMEZONE,
  MANAGER_HELP_SUPPORT_EVENTS,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';
import { toSupportUuidOrNull } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerHelpSupportActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-types/manager-settings-help-support.types.js';

export async function resolveSupportBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
  const rows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(timezone), ''), $2) AS tz
       FROM public.libraries
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, MANAGER_HELP_SUPPORT_DEFAULT_TIMEZONE],
  )) as Array<{ tz: string }>;
  const tz = rows[0]?.tz?.trim() || MANAGER_HELP_SUPPORT_DEFAULT_TIMEZONE;
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: MANAGER_HELP_SUPPORT_DEFAULT_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }
}

export async function recordSupportTicketAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerHelpSupportActorContext;
    readonly libraryId: string;
    readonly branchId: string;
    readonly ticketId: string;
    readonly ticketCode: string;
    readonly operation: string;
    readonly eventType: string;
    readonly detail: string;
    readonly newValue: Record<string, unknown>;
  },
): Promise<void> {
  const actorId = toSupportUuidOrNull(input.actor.actorId);
  const requestId = toSupportUuidOrNull(input.actor.requestId);
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       'admin_support_tickets', $5::text, $6::uuid, $7::uuid, '{}'::jsonb, $8::jsonb, $9
     )`,
    [
      randomUUID(), actorId, input.actor.actorRole ?? null, input.operation,
      input.ticketId, requestId, input.libraryId,
      JSON.stringify(input.newValue), input.detail.slice(0, 255),
    ],
  );
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version,
       available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
    [
      randomUUID(), randomUUID(), input.eventType, input.ticketId,
      JSON.stringify({ libraryId: input.libraryId, branchId: input.branchId, actorId, requestId, ticketId: input.ticketId, ticketCode: input.ticketCode, ...input.newValue }),
    ],
  );
}

export function recordSupportTicketCreatedAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerHelpSupportActorContext;
    readonly libraryId: string;
    readonly branchId: string;
    readonly ticketId: string;
    readonly ticketCode: string;
    readonly category: string;
    readonly priority: string;
  },
): Promise<void> {
  return recordSupportTicketAuditAndOutbox(manager, {
    ...input,
    operation: 'SUPPORT_TICKET_CREATED',
    eventType: MANAGER_HELP_SUPPORT_EVENTS.TICKET_CREATED,
    detail: `Created support ticket ${input.ticketCode}`,
    newValue: { ticketCode: input.ticketCode, branchId: input.branchId, category: input.category, priority: input.priority, status: 'OPEN' },
  });
}
