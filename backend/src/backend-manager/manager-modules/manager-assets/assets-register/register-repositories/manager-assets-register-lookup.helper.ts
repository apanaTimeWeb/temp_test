// RESPONSIBILITY: Read-only lookup helpers (tenant business date, branch ownership, default branch) keeping read repository <= 200L (Rule 75).
// FLOW: ManagerAssetsRegisterReadRepository -> manager-assets-register-lookup.helper.ts -> PostgreSQL

import { MANAGER_ASSETS_REGISTER_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';

import type { EntityManager } from 'typeorm';

export async function resolveAssetRegisterTenantBusinessDate(
  manager: EntityManager,
  libraryId: string,
): Promise<string> {
  const rows = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE(
       (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
       $2::text
     ))::date::text AS "businessDate"`,
    [libraryId, MANAGER_ASSETS_REGISTER_DEFAULT_TIMEZONE],
  )) as Array<{ businessDate?: string }>;
  return (
    rows[0]?.businessDate ??
    new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_ASSETS_REGISTER_DEFAULT_TIMEZONE }).format(new Date())
  );
}

export async function assetRegisterBranchBelongsToLibrary(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS found FROM public.branches
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ found: number }>;
  return rows.length > 0;
}

export async function resolveAssetRegisterDefaultBranchId(
  manager: EntityManager,
  libraryId: string,
): Promise<string | null> {
  const settingsRows = (await manager.query(
    `SELECT branch_id::text AS "branchId" FROM public.admin_branch_settings
      WHERE library_id = $1::uuid AND deleted_at IS NULL
      ORDER BY created_at ASC, id ASC LIMIT 1`,
    [libraryId],
  )) as Array<{ branchId: string }>;
  if (settingsRows[0]?.branchId) return settingsRows[0].branchId;

  const branchRows = (await manager.query(
    `SELECT id::text AS "branchId" FROM public.branches
      WHERE library_id = $1::uuid AND deleted_at IS NULL
      ORDER BY created_at ASC, id ASC LIMIT 1`,
    [libraryId],
  )) as Array<{ branchId: string }>;
  return branchRows[0]?.branchId ?? null;
}
