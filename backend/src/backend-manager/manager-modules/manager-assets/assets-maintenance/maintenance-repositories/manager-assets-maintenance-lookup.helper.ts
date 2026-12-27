// RESPONSIBILITY: Read-only lookup helpers (business date & asset dropdown) keeping maintenance read repo <= 200L (Rule 75).
// FLOW: ManagerAssetsMaintenanceReadRepository -> manager-assets-maintenance-lookup.helper.ts -> PostgreSQL

import { MANAGER_ASSETS_MAINTENANCE_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAssetOptionItem } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-types/manager-assets-maintenance.types.js';

export async function resolveMaintenanceTenantBusinessDate(
  manager: EntityManager,
  libraryId: string,
): Promise<string> {
  const rows = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE(
       (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
       $2::text
     ))::date::text AS "businessDate"`,
    [libraryId, MANAGER_ASSETS_MAINTENANCE_DEFAULT_TIMEZONE],
  )) as Array<{ businessDate?: string }>;
  return (
    rows[0]?.businessDate ??
    new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_ASSETS_MAINTENANCE_DEFAULT_TIMEZONE }).format(new Date())
  );
}

export async function listMaintenanceAssetOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<ManagerAssetOptionItem[]> {
  const params: unknown[] = [libraryId];
  let where = `library_id = $1::uuid AND deleted_at IS NULL AND status::text NOT IN ('RETIRED', 'DISPOSED')`;
  if (branchId) {
    params.push(branchId);
    where += ` AND branch_id = $${params.length}::uuid`;
  }
  return (await manager.query(
    `SELECT id::text AS id, name, category, location_within_branch AS "locationWithinBranch", status::text AS status
       FROM public.admin_assets
      WHERE ${where}
      ORDER BY name ASC, id ASC
      LIMIT 200`,
    params,
  )) as ManagerAssetOptionItem[];
}
