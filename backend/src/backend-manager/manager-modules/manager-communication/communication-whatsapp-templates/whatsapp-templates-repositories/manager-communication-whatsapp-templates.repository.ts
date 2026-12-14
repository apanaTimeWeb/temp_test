// RESPONSIBILITY: Parameterized SQL repository for manager WhatsApp templates (admin_whatsapp_templates).
// FLOW: ManagerCommunicationWhatsappTemplatesService -> ManagerCommunicationWhatsappTemplatesRepository -> PostgreSQL (admin_whatsapp_templates)

import { Injectable } from '@nestjs/common';

import { ManagerCommunicationWhatsappTemplatesNotFoundException } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerWhatsappTemplateDomain,
  ManagerWhatsappTemplatePreviewDomain,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type {
  ManagerWhatsappTemplatePreviewQueryDto,
  ManagerWhatsappTemplatesQueryDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-dto/manager-communication-whatsapp-templates.dto.js';

/**
 * [Scope: TENANT_DB] manager-communication-whatsapp-templates.repository implementation.
 */
@Injectable()
export class ManagerCommunicationWhatsappTemplatesRepository {
  async listTemplates(
    manager: EntityManager,
    libraryId: string,
    query: ManagerWhatsappTemplatesQueryDto,
  ): Promise<ManagerWhatsappTemplateDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (query.category?.trim()) {
      params.push(query.category.trim());
      where += ` AND LOWER(category) = LOWER($${params.length})`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 50));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        id, template_key AS "templateKey", title, category, icon,
        body, trigger_event AS "triggerEvent", dispatch_mode AS "dispatchMode"
       FROM public.admin_whatsapp_templates
      WHERE ${where}
      ORDER BY title ASC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerWhatsappTemplateDomain[];

    return rows;
  }

  async previewTemplate(
    manager: EntityManager,
    libraryId: string,
    id: string,
    query: ManagerWhatsappTemplatePreviewQueryDto,
  ): Promise<ManagerWhatsappTemplatePreviewDomain> {
    const rows = (await manager.query(
      `SELECT
        id, template_key AS "templateKey", title, category, icon,
        body, trigger_event AS "triggerEvent", dispatch_mode AS "dispatchMode"
       FROM public.admin_whatsapp_templates
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerWhatsappTemplateDomain[];

    const tpl = rows[0];
    if (!tpl) throw new ManagerCommunicationWhatsappTemplatesNotFoundException('WhatsApp template not found');

    const renderedPreview = tpl.body
      .replace(/\{\{student_name\}\}/gi, query.studentName?.trim() || 'Rahul Sharma')
      .replace(/\{\{amount\}\}/gi, query.amount?.trim() || 'INR 1,200');

    return {
      ...tpl,
      renderedPreview,
    };
  }
}
