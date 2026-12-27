// RESPONSIBILITY: Parameterized SQL write repository for WhatsApp template updates and test dispatches with locking, audit, and outbox.
// FLOW: service -> ManagerCommunicationWhatsappTemplatesRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_WHATSAPP_TEMPLATES_EVENTS,
  MANAGER_WHATSAPP_TEMPLATE_DEFAULTS,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';
import {
  ManagerCommunicationWhatsappTemplatesConflictException,
  ManagerCommunicationWhatsappTemplatesNotFoundException,
  ManagerCommunicationWhatsappTemplatesValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';
import {
  extractWhatsappTemplateTokens,
  findUnknownWhatsappTemplateTokens,
  ManagerCommunicationWhatsappTemplatesMapper,
  renderWhatsappTemplatePreview,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-mappers/manager-communication-whatsapp-templates.mapper.js';
import {
  maskPhoneForAudit,
  recordTemplateAuditAndOutbox,
  unwrapReturningRows,
  WHATSAPP_TEMPLATE_SELECT_COLUMNS,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerWhatsappTemplateDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type {
  ManagerWhatsappTemplateRow,
  ManagerWhatsappTemplatesActorContext,
  ManagerWhatsappTemplateTestResult,
  ManagerWhatsappTemplateUpdateInput,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

/**
 * [Scope: TENANT_DB] manager-communication-whatsapp-templates write repository.
 */
@Injectable()
export class ManagerCommunicationWhatsappTemplatesRepository {
  async updateTemplate(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: ManagerWhatsappTemplateUpdateInput,
    actor: ManagerWhatsappTemplatesActorContext,
  ): Promise<ManagerWhatsappTemplateDomain> {
    const locked = (await manager.query(
      `SELECT id, title, body, dispatch_mode::text AS "dispatchMode", revision
         FROM public.admin_whatsapp_templates
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{ id: string; title: string; body?: string | null; dispatchMode: string; revision: number }>;

    const current = locked[0];
    if (!current) {
      throw new ManagerCommunicationWhatsappTemplatesNotFoundException('WhatsApp template not found');
    }
    if (Number(current.revision) !== input.expectedRevision) {
      throw new ManagerCommunicationWhatsappTemplatesConflictException('Template was modified by another user; refresh and try again');
    }
    // Validate balanced {{placeholder}} braces and preserve existing required placeholders.
    const nextBody = String(input.body ?? '');
    const strippedPairs = nextBody.replaceAll(/\{\{[a-zA-Z0-9_.]+\}\}/g, '').replaceAll(/\{[a-zA-Z0-9_.]+\}/g, '');
    if (strippedPairs.includes('{') || strippedPairs.includes('}')) {
      throw new ManagerCommunicationWhatsappTemplatesValidationException('Template contains malformed or unclosed placeholder braces');
    }
    const existingAllowedTokens = new Set(current.body ? extractWhatsappTemplateTokens(current.body) : []);
    const unknownTokens = findUnknownWhatsappTemplateTokens(nextBody).filter((tok) => !existingAllowedTokens.has(tok));
    if (unknownTokens.length > 0) {
      throw new ManagerCommunicationWhatsappTemplatesValidationException(
        `Template contains unsupported placeholder token(s): ${unknownTokens.map((tok) => `{${tok}}`).join(', ')}`,
      );
    }
    if (current.body) {
      const extractTokens = (text: string): Set<string> => {
        const matches = text.match(/\{\{[a-zA-Z0-9_.]+\}\}|\{[a-zA-Z0-9_.]+\}/g) ?? [];
        return new Set(matches);
      };
      const existingTokens = extractTokens(current.body);
      const nextTokens = extractTokens(nextBody);
      const missing = Array.from(existingTokens).filter((tok) => !nextTokens.has(tok));
      if (missing.length > 0) {
        throw new ManagerCommunicationWhatsappTemplatesValidationException(
          `Template is missing required placeholder(s): ${missing.join(', ')}`,
        );
      }
    }

    const updatedRaw = await manager.query(
      `UPDATE public.admin_whatsapp_templates
          SET body = $3,
              title = COALESCE($4, title),
              dispatch_mode = COALESCE($5::public.admin_whatsapp_templates_dispatch_mode_enum, dispatch_mode),
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND revision = $6::int AND deleted_at IS NULL
        RETURNING ${WHATSAPP_TEMPLATE_SELECT_COLUMNS}`,
      [libraryId, id, input.body, input.title ?? null, input.dispatchMode ?? null, input.expectedRevision],
    );
    const row = unwrapReturningRows<ManagerWhatsappTemplateRow>(updatedRaw)[0];
    if (!row) {
      throw new ManagerCommunicationWhatsappTemplatesConflictException('Template revision conflict; refresh and try again');
    }
    const domain = ManagerCommunicationWhatsappTemplatesMapper.toDomain(row);

    await recordTemplateAuditAndOutbox(manager, {
      actor,
      libraryId,
      resourceType: 'admin_whatsapp_templates',
      resourceId: domain.id,
      aggregateId: domain.id,
      operation: MANAGER_WHATSAPP_TEMPLATES_EVENTS.UPDATED,
      eventType: MANAGER_WHATSAPP_TEMPLATES_EVENTS.UPDATED,
      detail: `Updated WhatsApp template ${domain.templateKey}`,
      oldValue: { title: current.title, dispatchMode: current.dispatchMode, revision: current.revision },
      newValue: { title: domain.title, dispatchMode: domain.dispatchMode, revision: domain.revision },
      payload: {
        templateId: domain.id,
        templateKey: domain.templateKey,
        dispatchMode: domain.dispatchMode,
        revision: domain.revision,
      },
    });

    return domain;
  }

  async resetTemplateToDefault(
    manager: EntityManager,
    libraryId: string,
    id: string,
    expectedRevision: number,
    actor: ManagerWhatsappTemplatesActorContext,
  ): Promise<ManagerWhatsappTemplateDomain> {
    const locked = (await manager.query(
      `SELECT id, template_key AS "templateKey", title, body, dispatch_mode::text AS "dispatchMode", revision
         FROM public.admin_whatsapp_templates
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as Array<{ id: string; templateKey: string; title: string; body: string; dispatchMode: string; revision: number }>;

    const current = locked[0];
    if (!current) throw new ManagerCommunicationWhatsappTemplatesNotFoundException('WhatsApp template not found');
    if (Number(current.revision) !== expectedRevision) {
      throw new ManagerCommunicationWhatsappTemplatesConflictException('Template was modified by another user; refresh and try again');
    }
    const defaultBody = MANAGER_WHATSAPP_TEMPLATE_DEFAULTS[current.templateKey];
    if (!defaultBody) {
      throw new ManagerCommunicationWhatsappTemplatesValidationException(`No canonical default body exists for template key: ${current.templateKey}`);
    }

    const updatedRaw = await manager.query(
      `UPDATE public.admin_whatsapp_templates
          SET body = $3, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND revision = $4::int AND deleted_at IS NULL
        RETURNING ${WHATSAPP_TEMPLATE_SELECT_COLUMNS}`,
      [libraryId, id, defaultBody, expectedRevision],
    );
    const row = unwrapReturningRows<ManagerWhatsappTemplateRow>(updatedRaw)[0];
    if (!row) throw new ManagerCommunicationWhatsappTemplatesConflictException('Template revision conflict; refresh and try again');
    const domain = ManagerCommunicationWhatsappTemplatesMapper.toDomain(row);

    await recordTemplateAuditAndOutbox(manager, {
      actor, libraryId, resourceType: 'admin_whatsapp_templates', resourceId: domain.id, aggregateId: domain.id,
      operation: 'WHATSAPP_TEMPLATE_RESET_DEFAULT', eventType: MANAGER_WHATSAPP_TEMPLATES_EVENTS.UPDATED,
      detail: `Reset WhatsApp template ${domain.templateKey} to canonical default`,
      oldValue: { title: current.title, revision: current.revision },
      newValue: { title: domain.title, revision: domain.revision, resetToDefault: true },
      payload: { templateId: domain.id, templateKey: domain.templateKey, revision: domain.revision, resetToDefault: true },
    });
    return domain;
  }

  async sendTestMessage(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: { branchId: string; phone: string; renderedMessage?: string },
    actor: ManagerWhatsappTemplatesActorContext,
  ): Promise<ManagerWhatsappTemplateTestResult> {
    const rows = (await manager.query(
      `SELECT id, template_key AS "templateKey", title, body, dispatch_mode::text AS "dispatchMode"
         FROM public.admin_whatsapp_templates
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id],
    )) as Array<{ id: string; templateKey: string; title: string; body: string; dispatchMode: string }>;

    const tpl = rows[0];
    if (!tpl) {
      throw new ManagerCommunicationWhatsappTemplatesNotFoundException('WhatsApp template not found');
    }

    const libRows = (await manager.query(
      `SELECT NULLIF(BTRIM(name), '') AS "libraryName"
         FROM public.libraries
        WHERE id = $1::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId],
    )) as Array<{ libraryName?: string | null }>;
    const resolvedLibraryName = libRows[0]?.libraryName?.trim() || 'Library';

    // Always render server-side from approved DB template body (ignore any client-supplied renderedMessage to prevent spoofing).
    const rendered = renderWhatsappTemplatePreview(tpl.body, {
      studentName: 'Test Student',
      amount: 'INR 1,200',
      dueDate: '2026-01-31',
      planName: 'Sample Plan',
      libraryName: resolvedLibraryName,
      seat: 'S-01',
      phone: maskPhoneForAudit(input.phone),
    });
    const logId = randomUUID();
    const dispatchMode = (tpl.dispatchMode || 'MANUAL_FREE_WEB').slice(0, 32);
    const providerConfigured = Boolean(process.env.WHATSAPP_API_URL?.trim() && process.env.WHATSAPP_ACCESS_TOKEN?.trim());
    const providerStatus: 'NOT_CONFIGURED' | 'QUEUED' = providerConfigured ? 'QUEUED' : 'NOT_CONFIGURED';

    await manager.query(
      `INSERT INTO public.admin_whatsapp_logs (
         id, library_id, branch_id, template_id, recipient_phone,
         status, message_type, dispatch_mode, message_content, revision
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5,
         'QUEUED'::public.admin_whatsapp_logs_status_enum, 'TEST_TEMPLATE', $6, $7, 0
       )`,
      [logId, libraryId, input.branchId, tpl.id, input.phone.slice(0, 32), dispatchMode, rendered],
    );

    await recordTemplateAuditAndOutbox(manager, {
      actor,
      libraryId,
      resourceType: 'admin_whatsapp_logs',
      resourceId: logId,
      aggregateId: logId,
      operation: 'WHATSAPP_TEMPLATE_TEST_QUEUED',
      eventType: MANAGER_WHATSAPP_TEMPLATES_EVENTS.LOG_DISPATCHED,
      detail: `Queued test WhatsApp message for template ${tpl.templateKey}`,
      newValue: {
        logId,
        templateId: tpl.id,
        branchId: input.branchId,
        dispatchMode,
        recipientPhoneMasked: maskPhoneForAudit(input.phone),
      },
      payload: {
        logId,
        templateId: tpl.id,
        branchId: input.branchId,
        messageType: 'TEST_TEMPLATE',
        dispatchMode,
        status: 'QUEUED',
        providerStatus,
      },
    });

    return { logId, templateId: tpl.id, phone: maskPhoneForAudit(input.phone), message: rendered, status: 'QUEUED', providerStatus };
  }
}
