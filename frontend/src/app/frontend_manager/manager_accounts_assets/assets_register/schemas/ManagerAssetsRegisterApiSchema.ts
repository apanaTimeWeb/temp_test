// RESPONSIBILITY: Boundary Zod validation and normalization for assets_register API responses.
// DATA FLOW: apiFetch response -> ManagerAssetsRegister*Schema.safeParse -> typed domain models.

import {
  MANAGER_ASSETS_REGISTER_LIMITS,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { z } from 'zod';

const RawAssetSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    backendId: z.string().optional(),
    assetCode: z.string().nullable().optional(),
    branchId: z.string().nullable().optional(),
    name: z.string().max(MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX).optional().default(''),
    category: z.string().max(MANAGER_ASSETS_REGISTER_LIMITS.CATEGORY_MAX).optional().default(''),
    purchaseDate: z
      .string()
      .nullable()
      .optional()
      .transform((v) => v ?? ''),
    warrantyExpiryDate: z.string().nullable().optional(),
    purchaseValue: z.coerce.number().optional(),
    purchaseCostMinor: z.coerce.number().optional(),
    currentValue: z.coerce.number().optional(),
    currentBookValueMinor: z.coerce.number().optional(),
    currency: z.string().optional(),
    location: z.string().max(MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX).nullable().optional(),
    locationWithinBranch: z
      .string()
      .max(MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX)
      .nullable()
      .optional(),
    vendorName: z.string().max(MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX).nullable().optional(),
    serialNumber: z
      .string()
      .max(MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX)
      .nullable()
      .optional(),
    notes: z.string().max(MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX).nullable().optional(),
    amcStatus: z.string().nullable().optional(),
    status: z.string().max(MANAGER_ASSETS_REGISTER_LIMITS.STATUS_MAX).optional().default('active'),
  })
  .strict();

function normalizeStatus(raw: string): ManagerAssetsRegisterAsset['status'] {
  const normalized = raw.trim().toLowerCase().replace(/-/g, '_');
  if (
    normalized === 'maintenance' ||
    normalized === 'under_maintenance' ||
    normalized === 'under_repair' ||
    normalized === 'maintenance_required' ||
    normalized === 'needs_repair'
  ) {
    return 'maintenance';
  }
  if (normalized === 'disposed' || normalized === 'retired') {
    return 'disposed';
  }
  return 'active';
}

function normalizeAsset(row: z.infer<typeof RawAssetSchema>, idx: number): ManagerAssetsRegisterAsset {
  const isPureNumeric = /^\d+$/.test(String(row.id));
  const numId = typeof row.id === 'number' ? row.id : isPureNumeric ? Number.parseInt(String(row.id), 10) : idx + 1;
  const purchaseVal = row.purchaseValue ?? row.purchaseCostMinor ?? 0;
  return {
    id: Number.isSafeInteger(numId) && numId > 0 ? numId : idx + 1,
    backendId: row.backendId?.trim() || String(row.id),
    ...(row.assetCode?.trim() ? { assetCode: row.assetCode.trim() } : {}),
    ...(row.branchId ? { branchId: row.branchId } : {}),
    name: row.name,
    category: row.category,
    purchaseDate: row.purchaseDate,
    ...(row.warrantyExpiryDate?.trim() ? { warrantyExpiryDate: row.warrantyExpiryDate.trim() } : {}),
    purchaseValue: purchaseVal,
    currentValue: row.currentValue ?? row.currentBookValueMinor ?? purchaseVal,
    ...(row.currency?.trim() ? { currency: row.currency.trim() } : {}),
    location: row.location ?? row.locationWithinBranch ?? '',
    ...(row.amcStatus?.trim() ? { amcStatus: row.amcStatus.trim() } : {}),
    status: normalizeStatus(row.status),
    ...(row.vendorName ? { vendorName: row.vendorName } : {}),
    ...(row.serialNumber ? { serialNumber: row.serialNumber } : {}),
    ...(row.notes ? { notes: row.notes } : {}),
  };
}

export const ManagerAssetsRegisterItemSchema = RawAssetSchema.transform((row) =>
  normalizeAsset(row, 0),
);

export const ManagerAssetsRegisterListSchema = z
  .union([
    z.array(RawAssetSchema),
    z.object({ items: z.array(RawAssetSchema) }).strict(),
  ])
  .transform((payload): ManagerAssetsRegisterAsset[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, idx) => normalizeAsset(row, idx));
  });

export const ManagerAssetsRegisterDeleteSchema = z
  .object({
    id: z.string().optional(),
    deleted: z.boolean(),
  })
  .strict();

export const ManagerAssetsRegisterExportCsvSchema = z
  .object({
    filename: z.string().min(1),
    csv: z.string(),
    count: z.coerce.number().int().min(0),
    totalMatching: z.coerce.number().int().min(0).optional(),
    truncated: z.boolean().optional(),
  })
  .strict();

export const ManagerAssetsRegisterKpisSchema = z
  .object({
    totalAssets: z.coerce.number().int().min(0),
    operationalCount: z.coerce.number().int().min(0),
    maintenanceRequiredCount: z.coerce.number().int().min(0),
    underRepairCount: z.coerce.number().int().min(0),
    disposedCount: z.coerce.number().int().min(0),
    totalBookValueMinor: z.string(),
    currency: z.string().min(1),
  })
  .strict();

export type ManagerAssetsRegisterDeleteResult = z.infer<typeof ManagerAssetsRegisterDeleteSchema>;
export type ManagerAssetsRegisterExportCsvResult = z.infer<typeof ManagerAssetsRegisterExportCsvSchema>;
