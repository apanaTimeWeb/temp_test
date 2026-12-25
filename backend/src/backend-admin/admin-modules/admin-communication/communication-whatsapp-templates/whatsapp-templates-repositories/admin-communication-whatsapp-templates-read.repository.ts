// RESPONSIBILITY: Parameterized read SQL queries and row locks for public.admin_whatsapp_templates.
// FLOW: AdminCommunicationWhatsappTemplatesRepository -> read.repository.ts -> PostgreSQL

import {
  escapeWhatsappTemplateLikePattern,
  mapAdminWhatsappTemplateRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-mappers/admin-communication-whatsapp-templates.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationWhatsappTemplateDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';
import type { AdminWhatsappTemplateSqlRow } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-types/admin-communication-whatsapp-templates.types.js';

const SELECT_COLUMNS = `id, library_id, template_key, title, category, icon, body, trigger_event, dispatch_mode, revision, created_at, updated_at`;

export async function queryAdminWhatsappTemplatesList(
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
    whereSql += ` AND LOWER(COALESCE(NULLIF(BTRIM(category), ''), 'GENERAL')) = LOWER($${params.length})`;
  }
  if (dispatchMode) {
    params.push(dispatchMode);
    whereSql += ` AND dispatch_mode = $${params.length}::public.admin_whatsapp_templates_dispatch_mode_enum`;
  }
  if (search) {
    params.push(`%${escapeWhatsappTemplateLikePattern(search)}%`);
    const idx = params.length;
    whereSql += ` AND (template_key ILIKE $${idx} ESCAPE '\\' OR title ILIKE $${idx} ESCAPE '\\' OR body ILIKE $${idx} ESCAPE '\\' OR COALESCE(trigger_event, '') ILIKE $${idx} ESCAPE '\\')`;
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
    `SELECT ${SELECT_COLUMNS}
       FROM public.admin_whatsapp_templates${whereSql}
       ORDER BY created_at ASC, id ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    dataParams,
  )) as AdminWhatsappTemplateSqlRow[];
  return { items: rows.map(mapAdminWhatsappTemplateRow), total };
}

export async function findDuplicateWhatsappTemplateKey(
  manager: EntityManager,
  libraryId: string,
  templateKey: string,
): Promise<{ id: string; isSoftDeleted: boolean } | null> {
  const rows = (await manager.query(
    `SELECT id, (deleted_at IS NOT NULL) AS is_soft_deleted
       FROM public.admin_whatsapp_templates
      WHERE library_id = $1::uuid AND LOWER(template_key) = LOWER($2)
      ORDER BY (deleted_at IS NULL) DESC
      LIMIT 1`,
    [libraryId, templateKey],
  )) as Array<{ id: string; is_soft_deleted: boolean }>;
  if (!rows[0]) return null;
  return { id: rows[0].id, isSoftDeleted: Boolean(rows[0].is_soft_deleted) };
}

export async function findWhatsappTemplateByIdForUpdate(
  manager: EntityManager,
  libraryId: string,
  id: string,
): Promise<AdminCommunicationWhatsappTemplateDomain | null> {
  const rows = (await manager.query(
    `SELECT ${SELECT_COLUMNS}
       FROM public.admin_whatsapp_templates
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
      FOR UPDATE`,
    [libraryId, id],
  )) as AdminWhatsappTemplateSqlRow[];
  return rows[0] ? mapAdminWhatsappTemplateRow(rows[0]) : null;
}
