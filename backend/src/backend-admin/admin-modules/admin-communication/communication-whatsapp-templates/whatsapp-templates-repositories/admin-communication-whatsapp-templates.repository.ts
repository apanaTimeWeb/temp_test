// RESPONSIBILITY: Parameterized SQL repository for admin_whatsapp_templates.
// FLOW: Service -> Repository -> TenantDB
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type {
  AdminCommunicationWhatsappTemplateDomain,
  AdminWhatsappDispatchModeType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';
import {
  AdminWhatsappTemplatesConflictException,
  AdminWhatsappTemplatesNotFoundException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/admin-communication-whatsapp-templates.exceptions.js';
import {
  type AdminWhatsappTemplateSqlRow,
  mapAdminWhatsappTemplateRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-mappers/admin-communication-whatsapp-templates.mapper.js';

/**
 * [Scope: TENANT_DB] admin-communication-whatsapp-templates.repository implementation.
 */
@Injectable()
export class AdminCommunicationWhatsappTemplatesRepository {
  async listTemplates(manager: EntityManager, gymId: string): Promise<AdminCommunicationWhatsappTemplateDomain[]> {
    const rows = (await manager.query(
      `SELECT * FROM public.admin_whatsapp_templates WHERE gym_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC`,
      [gymId],
    )) as AdminWhatsappTemplateSqlRow[];
    return rows.map(mapAdminWhatsappTemplateRow);
  }

  async createTemplate(
    manager: EntityManager,
    input: {
      gymId: string;
      templateKey: string;
      title: string;
      category: string | null;
      icon: string | null;
      body: string;
      triggerEvent: string | null;
      dispatchMode: AdminWhatsappDispatchModeType;
    },
  ): Promise<AdminCommunicationWhatsappTemplateDomain> {
    const dup = (await manager.query(
      `SELECT id FROM public.admin_whatsapp_templates WHERE gym_id = $1::uuid AND LOWER(template_key) = LOWER($2) AND deleted_at IS NULL`,
      [input.gymId, input.templateKey],
    )) as Array<{ id: string }>;
    if (dup.length > 0) {
      throw new AdminWhatsappTemplatesConflictException('Template key already exists for this gym');
    }

    const rows = (await manager.query(
      `INSERT INTO public.admin_whatsapp_templates (
        gym_id, template_key, title, category, icon, body, trigger_event, dispatch_mode
      ) VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        input.gymId,
        input.templateKey,
        input.title,
        input.category,
        input.icon,
        input.body,
        input.triggerEvent,
        input.dispatchMode,
      ],
    )) as AdminWhatsappTemplateSqlRow[];
    return mapAdminWhatsappTemplateRow(rows[0]!);
  }

  async updateTemplate(
    manager: EntityManager,
    gymId: string,
    id: string,
    patch: {
      title?: string;
      category?: string | null;
      icon?: string | null;
      body?: string;
      triggerEvent?: string | null;
      dispatchMode?: AdminWhatsappDispatchModeType;
    },
  ): Promise<AdminCommunicationWhatsappTemplateDomain> {
    const sets: string[] = ['updated_at = NOW()', 'revision = revision + 1'];
    const params: unknown[] = [gymId, id];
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
      sets.push(`dispatch_mode = $${params.length}`);
    }

    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_whatsapp_templates SET ${sets.join(', ')}
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL RETURNING *`,
      params,
    )) as AdminWhatsappTemplateSqlRow[];
    if (rows.length === 0) throw new AdminWhatsappTemplatesNotFoundException();
    return mapAdminWhatsappTemplateRow(rows[0]!);
  }

  async softDeleteTemplate(manager: EntityManager, gymId: string, id: string): Promise<{ id: string }> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_whatsapp_templates SET deleted_at = NOW(), updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL RETURNING id`,
      [gymId, id],
    )) as Array<{ id: string }>;
    if (rows.length === 0) throw new AdminWhatsappTemplatesNotFoundException();
    return { id: rows[0]!.id };
  }
}
