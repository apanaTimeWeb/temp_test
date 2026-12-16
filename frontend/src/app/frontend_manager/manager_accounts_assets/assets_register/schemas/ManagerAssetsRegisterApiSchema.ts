import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { z } from 'zod';

const RawAssetSchema = z.object({
  id: z.union([z.number(), z.string()]),
  name: z.string().optional().default(''),
  category: z.string().optional().default('General'),
  purchaseDate: z.string().nullable().optional().transform((v) => v ?? ''),
  purchaseValue: z.coerce.number().optional(),
  purchaseCostMinor: z.coerce.number().optional(),
  currentValue: z.coerce.number().optional(),
  currentBookValueMinor: z.coerce.number().optional(),
  location: z.string().nullable().optional(),
  locationWithinBranch: z.string().nullable().optional(),
  status: z.string().optional().default('active'),
}).passthrough();

function normalizeStatus(raw: string): ManagerAssetsRegisterAsset['status'] {
  const lower = raw.trim().toLowerCase();
  if (lower === 'maintenance' || lower === 'under_maintenance' || lower === 'needs-repair') {
    return 'maintenance';
  }
  if (lower === 'disposed' || lower === 'retired') {
    return 'disposed';
  }
  return 'active';
}

function normalizeAsset(row: z.infer<typeof RawAssetSchema>, idx: number): ManagerAssetsRegisterAsset {
  const numId = typeof row.id === 'number' ? row.id : Number.parseInt(String(row.id).replace(/\D/g, ''), 10);
  const purchaseVal = row.purchaseValue ?? row.purchaseCostMinor ?? 0;
  return {
    ...(row as unknown as ManagerAssetsRegisterAsset),
    id: Number.isFinite(numId) && numId > 0 ? numId : idx + 1,
    backendId: String(row.id),
    name: row.name,
    category: row.category,
    purchaseDate: row.purchaseDate,
    purchaseValue: purchaseVal,
    currentValue: row.currentValue ?? row.currentBookValueMinor ?? purchaseVal,
    location: row.location ?? row.locationWithinBranch ?? 'Main Hall',
    status: normalizeStatus(row.status),
  };
}

export const ManagerAssetsRegisterItemSchema = RawAssetSchema.transform((row) =>
  normalizeAsset(row, 0),
);

export const ManagerAssetsRegisterListSchema = z
  .union([
    z.array(RawAssetSchema),
    z.object({ items: z.array(RawAssetSchema) }).passthrough(),
  ])
  .transform((payload): ManagerAssetsRegisterAsset[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, idx) => normalizeAsset(row, idx));
  });

export const ManagerAssetsRegisterExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerAssetsRegisterExportCsvResult = z.infer<typeof ManagerAssetsRegisterExportCsvSchema>;
