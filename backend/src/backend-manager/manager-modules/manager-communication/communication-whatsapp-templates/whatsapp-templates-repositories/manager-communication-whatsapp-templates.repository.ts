// RESPONSIBILITY: Parameterized SQL repository for manager WhatsApp templates (admin_whatsapp_templates).
// FLOW: ManagerCommunicationWhatsappTemplatesService -> ManagerCommunicationWhatsappTemplatesRepository -> PostgreSQL (admin_whatsapp_templates)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerCommunicationWhatsappTemplatesNotFoundException,
  ManagerCommunicationWhatsappTemplatesValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerWhatsappTemplateDomain,
  ManagerWhatsappTemplatePreviewDomain,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type {
  ManagerWhatsappTemplatePreviewQueryDto,
  ManagerWhatsappTemplatesQueryDto,
  SendTestManagerWhatsappTemplateDto,
  UpdateManagerWhatsappTemplateDto,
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
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where += ` AND (LOWER(title) LIKE LOWER($${params.length}) OR LOWER(body) LIKE LOWER($${params.length}))`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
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

  async updateTemplate(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: UpdateManagerWhatsappTemplateDto,
  ): Promise<ManagerWhatsappTemplateDomain> {
    const updatedRaw = await manager.query(
      `UPDATE public.admin_whatsapp_templates
          SET body = $3,
              title = COALESCE($4, title),
              dispatch_mode = COALESCE($5, dispatch_mode),
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id, template_key AS "templateKey", title, category, icon,
                  body, trigger_event AS "triggerEvent", dispatch_mode AS "dispatchMode"`,
      [libraryId, id, dto.body.trim(), dto.title?.trim() ?? null, dto.dispatchMode ?? null],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as ManagerWhatsappTemplateDomain[];
    if (!updated[0]) throw new ManagerCommunicationWhatsappTemplatesNotFoundException('WhatsApp template not found');
    return updated[0];
  }

  private async resolveDefaultBranchId(manager: EntityManager, libraryId: string, branchId?: string): Promise<string> {
    if (branchId) return branchId;
    const rows = (await manager.query(
      `SELECT id FROM public.admin_branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string }>;
    const resolved = rows[0]?.id;
    if (!resolved) {
      throw new ManagerCommunicationWhatsappTemplatesValidationException('Valid branchId UUID is required');
    }
    return resolved;
  }

  async sendTestMessage(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: SendTestManagerWhatsappTemplateDto,
  ): Promise<{ logId: string; templateId: string; phone: string; message: string; status: string }> {
    const rows = (await manager.query(
      `SELECT id, template_key AS "templateKey", title, body, dispatch_mode AS "dispatchMode"
         FROM public.admin_whatsapp_templates
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id],
    )) as Array<{ id: string; templateKey: string; title: string; body: string; dispatchMode: string }>;

    const tpl = rows[0];
    if (!tpl) throw new ManagerCommunicationWhatsappTemplatesNotFoundException('WhatsApp template not found');

    const resolvedBranchId = await this.resolveDefaultBranchId(manager, libraryId, dto.branchId);
    const rendered =
      dto.renderedMessage?.trim() ||
      tpl.body
        .replace(/\{\{student_name\}\}/gi, 'Test Student')
        .replace(/\{\{amount\}\}/gi, 'INR 1,200');
    const logId = randomUUID();

    await manager.query(
      `INSERT INTO public.admin_whatsapp_logs (
        id, library_id, branch_id, template_id, recipient_phone,
        status, message_type, dispatch_mode, message_content
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, 'QUEUED', 'TEST_TEMPLATE', $6, $7)`,
      [logId, libraryId, resolvedBranchId, tpl.id, dto.phone.trim(), tpl.dispatchMode || 'MANUAL_FREE_WEB', rendered],
    );

    return {
      logId,
      templateId: tpl.id,
      phone: dto.phone.trim(),
      message: rendered,
      status: 'QUEUED',
    };
  }
}
