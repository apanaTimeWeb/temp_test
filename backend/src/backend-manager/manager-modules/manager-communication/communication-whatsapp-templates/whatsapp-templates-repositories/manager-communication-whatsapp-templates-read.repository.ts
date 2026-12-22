// RESPONSIBILITY: Read-only parameterized SQL queries for WhatsApp templates, previews, and branch checks.
// FLOW: service | write repo -> ManagerCommunicationWhatsappTemplatesReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_WHATSAPP_TEMPLATES_LIMITS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';
import {
  ManagerCommunicationWhatsappTemplatesForbiddenException,
  ManagerCommunicationWhatsappTemplatesNotFoundException,
  ManagerCommunicationWhatsappTemplatesValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';
import { ManagerCommunicationWhatsappTemplatesMapper } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-mappers/manager-communication-whatsapp-templates.mapper.js';
import { WHATSAPP_TEMPLATE_SELECT_COLUMNS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerWhatsappTemplateDomain,
  ManagerWhatsappTemplatePreviewDomain,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type {
  ManagerWhatsappTemplateRow,
  ManagerWhatsappTemplatesListFilters,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

@Injectable()
export class ManagerCommunicationWhatsappTemplatesReadRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async resolveBranchId(manager: EntityManager, libraryId: string, branchId?: string): Promise<string> {
    if (branchId) {
      const owned = await this.branchBelongsToLibrary(manager, libraryId, branchId);
      if (!owned) {
        throw new ManagerCommunicationWhatsappTemplatesForbiddenException('Branch does not belong to this library');
      }
      return branchId;
    }
    const rows = (await manager.query(
      `SELECT id FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string }>;
    const resolved = rows[0]?.id;
    if (!resolved) {
      throw new ManagerCommunicationWhatsappTemplatesValidationException('Valid branchId UUID is required');
    }
    return resolved;
  }

  async listTemplates(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerWhatsappTemplatesListFilters,
  ): Promise<{ items: ManagerWhatsappTemplateDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (filters.category) {
      params.push(filters.category);
      where += ` AND LOWER(COALESCE(category, '')) = LOWER($${params.length})`;
    }
    if (filters.search) {
      params.push(`%${filters.search}%`);
      where += ` AND (LOWER(title) LIKE LOWER($${params.length}) OR LOWER(body) LIKE LOWER($${params.length}))`;
    }

    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_WHATSAPP_TEMPLATES_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? MANAGER_WHATSAPP_TEMPLATES_LIMITS.LIST_LIMIT_MAX));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_whatsapp_templates WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rowParams = [...params, limit, offset];
    const rows = (await manager.query(
      `SELECT ${WHATSAPP_TEMPLATE_SELECT_COLUMNS}
         FROM public.admin_whatsapp_templates
        WHERE ${where}
        ORDER BY title ASC, id ASC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerWhatsappTemplateRow[];

    return {
      items: rows.map((row) => ManagerCommunicationWhatsappTemplatesMapper.toDomain(row)),
      total,
      page,
      limit,
    };
  }

  async previewTemplate(
    manager: EntityManager,
    libraryId: string,
    id: string,
    vars: { studentName?: string; amount?: string },
  ): Promise<ManagerWhatsappTemplatePreviewDomain> {
    const rows = (await manager.query(
      `SELECT ${WHATSAPP_TEMPLATE_SELECT_COLUMNS}
         FROM public.admin_whatsapp_templates
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerWhatsappTemplateRow[];

    const row = rows[0];
    if (!row) {
      throw new ManagerCommunicationWhatsappTemplatesNotFoundException('WhatsApp template not found');
    }
    const tpl = ManagerCommunicationWhatsappTemplatesMapper.toDomain(row);
    const renderedPreview = tpl.body
      .replaceAll(/\{\{student_name\}\}/gi, vars.studentName || '[Student Name]')
      .replaceAll(/\{\{amount\}\}/gi, vars.amount || '[Amount]');

    return { ...tpl, renderedPreview };
  }
}
