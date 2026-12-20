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

export async function recordSupportTicketCreatedAuditAndOutbox(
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
  const actorId = toSupportUuidOrNull(input.actor.actorId);
  const requestId = toSupportUuidOrNull(input.actor.requestId);
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, 'SUPPORT_TICKET_CREATED', NOW(), 'SUCCESS',
       'admin_support_tickets', $4::text, $5::uuid, $6::uuid, '{}'::jsonb, $7::jsonb, $8
     )`,
    [
      randomUUID(),
      actorId,
      input.actor.actorRole ?? null,
      input.ticketId,
      requestId,
      input.libraryId,
      JSON.stringify({ ticketCode: input.ticketCode, branchId: input.branchId, category: input.category, priority: input.priority, status: 'OPEN' }),
      `Created support ticket ${input.ticketCode}`.slice(0, 255),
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
      MANAGER_HELP_SUPPORT_EVENTS.TICKET_CREATED,
      input.ticketId,
      JSON.stringify({ libraryId: input.libraryId, branchId: input.branchId, actorId, requestId, ticketId: input.ticketId, ticketCode: input.ticketCode, category: input.category, priority: input.priority }),
    ],
  );
}
