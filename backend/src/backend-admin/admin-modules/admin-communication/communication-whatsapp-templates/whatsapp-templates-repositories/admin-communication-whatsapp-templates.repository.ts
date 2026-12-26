// RESPONSIBILITY: Facade repository delegating reads, locks, writes, audits, and outbox events for admin_whatsapp_templates.
// FLOW: AdminCommunicationWhatsappTemplatesService -> AdminCommunicationWhatsappTemplatesRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import {
  AdminWhatsappTemplatesConflictException,
  AdminWhatsappTemplatesNotFoundException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/admin-communication-whatsapp-templates.exceptions.js';
import {
  findDuplicateWhatsappTemplateKey,
  findWhatsappTemplateByIdForUpdate,
  queryAdminWhatsappTemplatesList,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates-read.repository.js';
import {
  insertAdminWhatsappTemplate,
  insertWhatsappTemplateAuditLog,
  insertWhatsappTemplateOutboxEvent,
  softDeleteAdminWhatsappTemplateRow,
  updateAdminWhatsappTemplateRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates-write.repository.js';
import { seedStarterWhatsappTemplatesIfEmpty } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates-seed.helper.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationWhatsappTemplateDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';
import type {
  AdminWhatsappTemplateAuditLogInput,
  AdminWhatsappTemplateCreateInput,
  AdminWhatsappTemplateOutboxEventInput,
  AdminWhatsappTemplateUpdatePatch,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-types/admin-communication-whatsapp-templates.types.js';

/**
 * [Scope: TENANT_DB] Thin facade over concern-split read/write repositories.
 */
@Injectable()
export class AdminCommunicationWhatsappTemplatesRepository {
  seedStarterTemplatesIfEmpty(manager: EntityManager, libraryId: string): Promise<boolean> {
    return seedStarterWhatsappTemplatesIfEmpty(manager, libraryId);
  }

  listTemplates(
    manager: EntityManager,
    libraryId: string,
    category?: string,
    dispatchMode?: string,
    page = 1,
    limit = 25,
    search?: string,
  ): Promise<{ items: AdminCommunicationWhatsappTemplateDomain[]; total: number }> {
    return queryAdminWhatsappTemplatesList(manager, libraryId, category, dispatchMode, page, limit, search);
  }

  findByIdForUpdate(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<AdminCommunicationWhatsappTemplateDomain | null> {
    return findWhatsappTemplateByIdForUpdate(manager, libraryId, id);
  }

  async createTemplate(
    manager: EntityManager,
    input: AdminWhatsappTemplateCreateInput,
  ): Promise<AdminCommunicationWhatsappTemplateDomain> {
    const dup = await findDuplicateWhatsappTemplateKey(manager, input.libraryId, input.templateKey);
    if (dup) {
      throw new AdminWhatsappTemplatesConflictException('Template key already exists for this library');
    }
    return insertAdminWhatsappTemplate(manager, input);
  }

  async updateTemplate(
    manager: EntityManager,
    libraryId: string,
    id: string,
    patch: AdminWhatsappTemplateUpdatePatch,
  ): Promise<AdminCommunicationWhatsappTemplateDomain> {
    const updated = await updateAdminWhatsappTemplateRow(manager, libraryId, id, patch);
    if (!updated) throw new AdminWhatsappTemplatesNotFoundException();
    return updated;
  }

  async softDeleteTemplate(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<{ id: string }> {
    const deleted = await softDeleteAdminWhatsappTemplateRow(manager, libraryId, id);
    if (!deleted) throw new AdminWhatsappTemplatesNotFoundException();
    return deleted;
  }

  recordAuditLog(manager: EntityManager, input: AdminWhatsappTemplateAuditLogInput): Promise<void> {
    return insertWhatsappTemplateAuditLog(manager, input);
  }

  recordOutboxEvent(manager: EntityManager, input: AdminWhatsappTemplateOutboxEventInput): Promise<void> {
    return insertWhatsappTemplateOutboxEvent(manager, input);
  }
}
