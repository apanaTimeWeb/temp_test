// RESPONSIBILITY: Helper for open-maintenance-log conflict checks and dynamic asset UPDATE SQL builder.
// FLOW: ManagerAssetsRegisterRepository -> manager-assets-register-write.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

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

export async function ensureInitialMaintenanceTicketOnRepair(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  asset: { id: string; assetCode?: string; name: string; currency?: string; vendorName?: string | null },
  reportedDate: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT COUNT(*)::int AS open_count
       FROM public.manager_asset_maintenance_logs
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND asset_id = $3::uuid
        AND deleted_at IS NULL AND status IN ('PENDING', 'OPEN', 'IN_PROGRESS')`,
    [libraryId, branchId, asset.id],
  )) as Array<{ open_count?: number }>;
  if (Number(rows[0]?.open_count ?? 0) > 0) return false;

  const issue = `Sent to maintenance from Asset Register: ${asset.assetCode || asset.name}`.slice(0, 255);
  const currency = (asset.currency?.trim().toUpperCase() || 'INR').slice(0, 3);
  const vendor = asset.vendorName?.trim() ? asset.vendorName.trim().slice(0, 160) : null;
  await manager.query(
    `INSERT INTO public.manager_asset_maintenance_logs (
      id, library_id, branch_id, asset_id, issue, reported_date, vendor_name, cost_minor, currency, status, priority, maintenance_type
    ) VALUES (
      $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6::date, $7, 0, $8,
      'OPEN'::public.manager_asset_maintenance_logs_status_enum, 'ROUTINE', 'BREAKDOWN'
    )`,
    [randomUUID(), libraryId, branchId, asset.id, issue, reportedDate, vendor, currency],
  );
  return true;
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
