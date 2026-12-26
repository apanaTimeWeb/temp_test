// RESPONSIBILITY: Helper for open-maintenance-log conflict checks and dynamic asset UPDATE SQL builder.
// FLOW: ManagerAssetsRegisterRepository -> manager-assets-register-write.helper.ts -> PostgreSQL

import {
  ManagerAssetsRegisterConflictException,
  ManagerAssetsRegisterValidationException,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-exceptions/manager-assets-register.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAssetRegisterStatus } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import type { UpdateManagerAssetDto } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-dto/manager-assets-register.dto.js';

export async function assertNoOpenMaintenanceLogs(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  assetId: string,
  action: 'delete' | 'retire',
): Promise<void> {
  const rows = (await manager.query(
    `SELECT COUNT(*)::int AS open_count
       FROM public.manager_asset_maintenance_logs
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND asset_id = $3::uuid
        AND deleted_at IS NULL AND status IN ('PENDING', 'OPEN', 'IN_PROGRESS')`,
    [libraryId, branchId, assetId],
  )) as Array<{ open_count?: number }>;
  if (Number(rows[0]?.open_count ?? 0) > 0) {
    throw new ManagerAssetsRegisterConflictException(
      `Cannot ${action} asset while open maintenance logs exist.`,
    );
  }
}

export function assertAssetAccountingInvariants(input: {
  purchaseDate?: string | null;
  warrantyExpiryDate?: string | null;
  purchaseCostMinor: string | number;
  currentBookValueMinor: string | number;
}): void {
  const cost = BigInt(String(input.purchaseCostMinor));
  const book = BigInt(String(input.currentBookValueMinor));
  if (book > cost) {
    throw new ManagerAssetsRegisterValidationException('Current book value cannot exceed purchase cost.');
  }
  if (input.purchaseDate && input.warrantyExpiryDate && input.warrantyExpiryDate < input.purchaseDate) {
    throw new ManagerAssetsRegisterValidationException('Warranty expiry date cannot be earlier than purchase date.');
  }
}

export function buildAssetUpdateSql(
  libraryId: string,
  id: string,
  branchId: string,
  dto: UpdateManagerAssetDto,
  nextStatus: ManagerAssetRegisterStatus | null,
  normalizedDates: { purchaseDate?: string | null; warrantyExpiryDate?: string | null },
): { sql: string; params: unknown[] } {
  const sets: string[] = [];
  const params: unknown[] = [libraryId, id, branchId];
  const push = (col: string, val: unknown, cast = '') => {
    params.push(val);
    sets.push(`${col} = $${params.length}${cast}`);
  };
  if (dto.name !== undefined) push('name', dto.name.trim());
  if (dto.category !== undefined) push('category', dto.category.trim());
  if (dto.locationWithinBranch !== undefined) push('location_within_branch', dto.locationWithinBranch.trim());
  if (normalizedDates.purchaseDate) push('purchase_date', normalizedDates.purchaseDate, '::date');
  if (dto.purchaseCostMinor !== undefined) push('purchase_cost_minor', String(dto.purchaseCostMinor), '::bigint');
  if (dto.currentBookValueMinor !== undefined) push('current_book_value_minor', String(dto.currentBookValueMinor), '::bigint');
  if (dto.currency !== undefined) push('currency', dto.currency.trim().toUpperCase());
  if (dto.vendorName !== undefined) push('vendor_name', dto.vendorName.trim());
  if (dto.warrantyExpiryDate !== undefined) push('warranty_expiry_date', normalizedDates.warrantyExpiryDate ?? null, '::date');
  if (dto.serialNumber !== undefined) push('serial_number', dto.serialNumber.trim() || null);
  if (dto.notes !== undefined) push('notes', dto.notes.trim() || null);
  if (nextStatus !== null) push('status', nextStatus, '::public.admin_assets_status_enum');
  sets.push('revision = revision + 1', 'updated_at = NOW()');
  return {
    sql: `UPDATE public.admin_assets SET ${sets.join(', ')} WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
    params,
  };
}
