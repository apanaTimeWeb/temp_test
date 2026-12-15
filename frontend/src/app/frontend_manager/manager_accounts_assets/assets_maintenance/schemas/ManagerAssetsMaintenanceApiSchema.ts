import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTable';
import { z } from 'zod';

const RawMaintenanceLogSchema = z.object({
  id: z.union([z.number(), z.string()]),
  assetName: z.string().optional().default(''),
  issue: z.string().optional().default(''),
  reportedDate: z.string().nullable().optional().transform((v) => v ?? ''),
  scheduledDate: z.string().nullable().optional().transform((v) => v ?? ''),
  vendor: z.string().nullable().optional(),
  vendorName: z.string().nullable().optional(),
  cost: z.coerce.number().optional(),
  costMinor: z.coerce.number().optional(),
  status: z.string().optional().default('pending'),
  priority: z.enum(['routine', 'urgent', 'emergency']).optional(),
  maintenanceType: z.enum(['preventive', 'breakdown', 'inspection']).optional(),
  autoPostToExpenses: z.boolean().optional(),
  expensePaymentSource: z.enum(['petty_cash', 'bank_direct']).optional(),
}).passthrough();

const RawAssetOptionSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  name: z.string().optional().default('Asset'),
  category: z.string().optional().default('Equipment'),
  location: z.string().nullable().optional(),
  locationWithinBranch: z.string().nullable().optional(),
  status: z.string().optional().default('Operational'),
}).passthrough();

function normalizeStatus(raw: string): MaintenanceLogItem['status'] {
  const lower = raw.trim().toLowerCase().replace(/_/g, '-');
  if (lower === 'completed') return 'completed';
  if (lower === 'in-progress') return 'in-progress';
  return 'pending';
}

function normalizeLog(row: z.infer<typeof RawMaintenanceLogSchema>, idx: number): MaintenanceLogItem {
  const numId = typeof row.id === 'number' ? row.id : Number.parseInt(String(row.id).replace(/\D/g, ''), 10);
  return {
    ...(row as unknown as MaintenanceLogItem),
    id: Number.isFinite(numId) && numId > 0 ? numId : idx + 1,
    backendId: String(row.id),
    assetName: row.assetName,
    issue: row.issue,
    reportedDate: row.reportedDate,
    scheduledDate: row.scheduledDate,
    vendor: row.vendor ?? row.vendorName ?? '',
    cost: row.cost ?? row.costMinor ?? 0,
    status: normalizeStatus(row.status),
  };
}

export const ManagerAssetsMaintenanceItemSchema = RawMaintenanceLogSchema.transform((row) =>
  normalizeLog(row, 0),
);

export const ManagerAssetsMaintenanceListSchema = z
  .union([
    z.array(RawMaintenanceLogSchema),
    z.object({ items: z.array(RawMaintenanceLogSchema) }).passthrough(),
  ])
  .transform((payload): MaintenanceLogItem[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, idx) => normalizeLog(row, idx));
  });

export const ManagerMaintenanceAssetsOptionsSchema = z
  .union([
    z.array(RawAssetOptionSchema),
    z.object({ items: z.array(RawAssetOptionSchema) }).passthrough(),
  ])
  .transform((payload) => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((r) => ({
      ...(r.id != null ? { id: String(r.id) } : {}),
      name: r.name,
      category: r.category,
      location: r.locationWithinBranch ?? r.location ?? 'Main Hall',
      status: r.status,
    }));
  });

export const ManagerAssetsMaintenanceExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerAssetsMaintenanceExportCsvResult = z.infer<typeof ManagerAssetsMaintenanceExportCsvSchema>;
