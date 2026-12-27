// RESPONSIBILITY: Read-only SQL query helper for active platform and admin announcements targeted to managers (Rule 75).
// FLOW: ManagerSettingsHelpSupportRepository.listAnnouncements -> PostgreSQL (superadmin_communication_notices_records)

import { resolveSupportBusinessDate } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-audit.helper.js';
import { assertSupportBranchBelongsToLibrary } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSupportAnnouncementDomain } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
import type { ManagerHelpSupportQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';

export async function listManagerAnnouncementsHelper(
  manager: EntityManager,
  libraryId: string,
  query: ManagerHelpSupportQueryDto,
  scopedBranchId?: string,
): Promise<{ items: ManagerSupportAnnouncementDomain[]; total: number; page: number; limit: number }> {
  if (scopedBranchId) await assertSupportBranchBelongsToLibrary(manager, libraryId, scopedBranchId);
  const businessDate = await resolveSupportBusinessDate(manager, libraryId);
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 50)));
  // Read platform broadcasts from MASTER_DB superadmin_communication_notices_records targeted to MANAGER role.
  const where = `deleted_at IS NULL
    AND UPPER(COALESCE(status, 'ACTIVE')) NOT IN ('ARCHIVED', 'DELETED', 'DRAFT', 'EXPIRED')
    AND COALESCE(delivery_channels, '["IN_APP"]'::jsonb) @> '["IN_APP"]'::jsonb
    AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
    AND (
      NULLIF(BTRIM(COALESCE(valid_till::text, '')), '') IS NULL
      OR (
        valid_till::text ~ '^\\d{4}-\\d{2}-\\d{2}'
        AND SUBSTRING(valid_till::text FROM 1 FOR 10)::date >= $2::date
      )
    )
    AND (
      COALESCE(audience_scope, 'ALL_LIBRARIES') = 'ALL_LIBRARIES'
      OR COALESCE(target_library_ids, '[]'::jsonb) @> jsonb_build_array($1::text)
    )`;
  const params: unknown[] = [libraryId, businessDate];
  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.superadmin_communication_notices_records WHERE ${where}`,
    params,
  )) as Array<{ total: number }>;
  const rows = (await manager.query(
    `SELECT id::text AS id, title, message, COALESCE(NULLIF(BTRIM(priority), ''), 'STANDARD') AS priority,
            COALESCE(created_at, updated_at)::text AS "createdAt"
       FROM public.superadmin_communication_notices_records
      WHERE ${where}
      ORDER BY COALESCE(updated_at, created_at) DESC, id DESC
      LIMIT $3 OFFSET $4`,
    [...params, limit, (page - 1) * limit],
  )) as ManagerSupportAnnouncementDomain[];
  return { items: rows, total: Number(countRows[0]?.total ?? 0), page, limit };
}
