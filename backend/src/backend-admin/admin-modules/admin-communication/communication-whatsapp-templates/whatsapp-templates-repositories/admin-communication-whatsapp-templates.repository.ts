// RESPONSIBILITY: Parameterized SQL repository for admin_whatsapp_templates.
// FLOW: AdminCommunicationWhatsappTemplatesService -> AdminCommunicationWhatsappTemplatesRepository -> PostgreSQL (admin_whatsapp_templates)

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminWhatsappTemplatesConflictException,
  AdminWhatsappTemplatesNotFoundException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/admin-communication-whatsapp-templates.exceptions.js';
import {
  type AdminWhatsappTemplateSqlRow,
  mapAdminWhatsappTemplateRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-mappers/admin-communication-whatsapp-templates.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminCommunicationWhatsappTemplateDomain,
  AdminWhatsappDispatchModeType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';

/**
 * [Scope: TENANT_DB] admin-communication-whatsapp-templates.repository implementation.
 */
@Injectable()
export class AdminCommunicationWhatsappTemplatesRepository {
  /**
   * @description Executes listTemplates operation.
   * @returns Promise resolving to the operation result.
   */
  async listTemplates(
    manager: EntityManager,
    libraryId: string,
    category?: string,
    dispatchMode?: string,
    page = 1,
    limit = 25,
    search?: string,
  ): Promise<{ items: AdminCommunicationWhatsappTemplateDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE library_id = $1::uuid AND deleted_at IS NULL`;
    if (category) {
      params.push(category);
      whereSql += ` AND LOWER(COALESCE(category, '')) = LOWER($${params.length})`;
    }
    if (dispatchMode) {
      params.push(dispatchMode);
      whereSql += ` AND dispatch_mode = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (template_key ILIKE $${idx} OR title ILIKE $${idx} OR body ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total FROM public.admin_whatsapp_templates${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT id, library_id, template_key, title, category, icon, body, trigger_event, dispatch_mode, created_at, updated_at
       FROM public.admin_whatsapp_templates${whereSql}
       ORDER BY created_at ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminWhatsappTemplateSqlRow[];
    return { items: rows.map(mapAdminWhatsappTemplateRow), total };
  }

  async createTemplate(
    manager: EntityManager,
    input: {
      libraryId: string;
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
      `SELECT id FROM public.admin_whatsapp_templates WHERE library_id = $1::uuid AND LOWER(template_key) = LOWER($2) AND deleted_at IS NULL`,
      [input.libraryId, input.templateKey],
    )) as Array<{ id: string }>;
    if (dup.length > 0) {
      throw new AdminWhatsappTemplatesConflictException('Template key already exists for this library');
    }

    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_whatsapp_templates (
        library_id, template_key, title, category, icon, body, trigger_event, dispatch_mode
      ) VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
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
    )) as AdminWhatsappTemplateSqlRow[];
    return mapAdminWhatsappTemplateRow(rows[0]!);
  }

  async updateTemplate(
    manager: EntityManager,
    libraryId: string,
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
      sets.push(`dispatch_mode = $${params.length}`);
    }

    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_whatsapp_templates SET ${sets.join(', ')}
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL RETURNING *`,
      params,
    )) as AdminWhatsappTemplateSqlRow[];
    if (rows.length === 0) throw new AdminWhatsappTemplatesNotFoundException();
    return mapAdminWhatsappTemplateRow(rows[0]!);
  }

  async softDeleteTemplate(manager: EntityManager, libraryId: string, id: string): Promise<{ id: string }> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_whatsapp_templates SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL RETURNING id`,
      [libraryId, id],
    )) as Array<{ id: string }>;
    if (rows.length === 0) throw new AdminWhatsappTemplatesNotFoundException();
    return { id: rows[0]!.id };
  }
}
