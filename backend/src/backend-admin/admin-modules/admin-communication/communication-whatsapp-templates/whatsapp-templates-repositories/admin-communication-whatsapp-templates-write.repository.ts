// RESPONSIBILITY: Parameterized write SQL queries for public.admin_whatsapp_templates, audit_logs, and outbox_events.
// FLOW: AdminCommunicationWhatsappTemplatesRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_WA_TEMPLATES_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';
import { AdminWhatsappTemplatesTransactionFailedException } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/admin-communication-whatsapp-templates.exceptions.js';

import { mapAdminWhatsappTemplateRow } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-mappers/admin-communication-whatsapp-templates.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationWhatsappTemplateDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';
import type {
  AdminWhatsappTemplateAuditLogInput,
  AdminWhatsappTemplateCreateInput,
  AdminWhatsappTemplateOutboxEventInput,
  AdminWhatsappTemplateSqlRow,
  AdminWhatsappTemplateUpdatePatch,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-types/admin-communication-whatsapp-templates.types.js';

export async function insertAdminWhatsappTemplate(
  manager: EntityManager,
  input: AdminWhatsappTemplateCreateInput,
): Promise<AdminCommunicationWhatsappTemplateDomain> {
  const rows = extractReturningRows(
    await manager.query(
      `INSERT INTO public.admin_whatsapp_templates (
         library_id, template_key, title, category, icon, body, trigger_event, dispatch_mode
       ) VALUES (
         $1::uuid, $2, $3, $4, $5, $6, $7, $8::public.admin_whatsapp_templates_dispatch_mode_enum
       )
       RETURNING id, library_id, template_key, title, category, icon, body, trigger_event, dispatch_mode, revision, created_at, updated_at`,
      [
        input.libraryId,
        input.templateKey,
        input.title,
        input.category,
        input.icon,
        input.body,
        input.triggerEvent,
        input.dispatchMode,
      ],
    ),
  ) as AdminWhatsappTemplateSqlRow[];
  const row = rows[0];
  if (!row) throw new AdminWhatsappTemplatesTransactionFailedException();
  return mapAdminWhatsappTemplateRow(row);
}

export async function updateAdminWhatsappTemplateRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  patch: AdminWhatsappTemplateUpdatePatch,
): Promise<AdminCommunicationWhatsappTemplateDomain | null> {
  const sets: string[] = ['updated_at = NOW()', 'revision = revision + 1'];
  const params: unknown[] = [libraryId, id];
  if (patch.title !== undefined) {
    params.push(patch.title);
    sets.push(`title = $${params.length}`);
  }
  if (patch.category !== undefined) {
    params.push(patch.category);
    sets.push(`category = $${params.length}`);
  }
  if (patch.icon !== undefined) {
    params.push(patch.icon);
    sets.push(`icon = $${params.length}`);
  }
  if (patch.body !== undefined) {
    params.push(patch.body);
    sets.push(`body = $${params.length}`);
  }
  if (patch.triggerEvent !== undefined) {
    params.push(patch.triggerEvent);
    sets.push(`trigger_event = $${params.length}`);
  }
  if (patch.dispatchMode !== undefined) {
    params.push(patch.dispatchMode);
    sets.push(`dispatch_mode = $${params.length}::public.admin_whatsapp_templates_dispatch_mode_enum`);
  }
  let revisionClause = '';
  if (patch.expectedRevision !== undefined) {
    params.push(patch.expectedRevision);
    revisionClause = ` AND revision = $${params.length}::int`;
  }

  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_whatsapp_templates
          SET ${sets.join(', ')}
        WHERE library_id = $1::uuid AND id = $2::uuid${revisionClause} AND deleted_at IS NULL
        RETURNING id, library_id, template_key, title, category, icon, body, trigger_event, dispatch_mode, revision, created_at, updated_at`,
      params,
    ),
  ) as AdminWhatsappTemplateSqlRow[];
  return rows[0] ? mapAdminWhatsappTemplateRow(rows[0]) : null;
}

export async function softDeleteAdminWhatsappTemplateRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
): Promise<{ id: string } | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_whatsapp_templates
          SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id],
    ),
  ) as Array<{ id: string }>;
  return rows[0] ? { id: rows[0].id } : null;
}

export async function insertWhatsappTemplateAuditLog(
  manager: EntityManager,
  input: AdminWhatsappTemplateAuditLogInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value, detail, ip_address
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_whatsapp_template', $6, $7::uuid, $8::jsonb, $9::jsonb, $10, $11::inet)`,
    [
      randomUUID(),
      input.libraryId,
      input.actorId,
      input.actorRole,
      input.operation,
      input.resourceId,
      input.requestId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      input.newValue ? JSON.stringify(input.newValue) : null,
      input.detail ?? null,
      input.ipAddress ?? null,
    ],
  );
}

export async function insertWhatsappTemplateOutboxEvent(
  manager: EntityManager,
  input: AdminWhatsappTemplateOutboxEventInput,
): Promise<void> {
  const eventId = randomUUID();
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      eventId,
      input.eventType,
      input.aggregateId,
      JSON.stringify({ ...input.payload, eventId }),
      ADMIN_WA_TEMPLATES_EVENT_SCHEMA_VERSION,
    ],
  );
}
