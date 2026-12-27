// RESPONSIBILITY: Zod boundary validation schemas for manager assets_maintenance API responses.
import type {
  MaintenanceAssetOption,
  MaintenanceLogItem,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { z } from 'zod';

const RawMaintenanceLogSchema = z.object({
  id: z.union([z.number(), z.string()]),
  backendId: z.string().optional(),
  branchId: z.string().optional(),
  assetId: z.string().optional(),
  assetCode: z.string().optional(),
  assetName: z.string().optional().default(''),
  locationWithinBranch: z.string().nullable().optional(),
  expenseId: z.string().nullable().optional(),
  issue: z.string().optional().default(''),
  reportedDate: z.string().nullable().optional(),
  scheduledDate: z.string().nullable().optional(),
  completedDate: z.string().nullable().optional(),
  vendor: z.string().nullable().optional(),
  vendorName: z.string().nullable().optional(),
  cost: z.coerce.number().optional(),
  costMinor: z.coerce.number().optional(),
  currency: z.string().optional(),
  status: z.string().optional().default('pending'),
  priority: z.enum(['routine', 'urgent', 'emergency']).optional(),
  type: z.enum(['preventive', 'breakdown', 'inspection']).optional(),
  maintenanceType: z.enum(['preventive', 'breakdown', 'inspection']).optional(),
  autoPostToExpenses: z.boolean().optional(),
  expensePaymentSource: z.enum(['petty_cash', 'bank_direct']).optional(),
}).strict();

const RawAssetOptionSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  name: z.string().optional().default(''),
  category: z.string().optional().default(''),
  location: z.string().nullable().optional(),
  locationWithinBranch: z.string().nullable().optional(),
  status: z.string().optional().default(''),
}).strict();

function normalizeStatus(raw: string): MaintenanceLogItem['status'] {
  const lower = raw.trim().toLowerCase().replace(/_/g, '-');
  if (lower === 'completed') return 'completed';
  if (lower === 'in-progress') return 'in-progress';
  return 'pending';
}

function normalizeLog(row: z.infer<typeof RawMaintenanceLogSchema>, idx: number): MaintenanceLogItem {
  const rawBackendId = row.backendId?.trim() || String(row.id);
  const isPureNumeric = /^\d+$/.test(String(row.id));
  const numId = typeof row.id === 'number' ? row.id : isPureNumeric ? Number.parseInt(String(row.id), 10) : idx + 1;
  return {
    id: Number.isFinite(numId) && numId > 0 ? numId : idx + 1,
    backendId: rawBackendId,
    ...(row.assetId ? { assetId: row.assetId } : {}),
    ...(row.expenseId !== undefined ? { expenseId: row.expenseId } : {}),
    assetName: row.assetName,
    issue: row.issue,
    reportedDate: row.reportedDate?.trim() ?? '',
    scheduledDate: row.scheduledDate?.trim() ?? '',
    vendor: row.vendor?.trim() ?? row.vendorName?.trim() ?? '',
    cost: row.cost ?? row.costMinor ?? 0,
    ...(row.currency ? { currency: row.currency } : {}),
    status: normalizeStatus(row.status),
    ...(row.priority ? { priority: row.priority } : {}),
    ...(row.type || row.maintenanceType ? { type: row.type ?? row.maintenanceType } : {}),
    ...(row.autoPostToExpenses !== undefined ? { autoPostToExpenses: row.autoPostToExpenses } : {}),
    ...(row.expensePaymentSource ? { expensePaymentSource: row.expensePaymentSource } : {}),
  };
}

export const ManagerAssetsMaintenanceItemSchema = RawMaintenanceLogSchema.transform((row) =>
  normalizeLog(row, 0),
);

export const ManagerAssetsMaintenanceListSchema = z
  .union([
    z.array(RawMaintenanceLogSchema),
    z.object({ items: z.array(RawMaintenanceLogSchema) }).strict(),
  ])
  .transform((payload): MaintenanceLogItem[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((row, idx) => normalizeLog(row, idx));
  });

export const ManagerMaintenanceAssetsOptionsSchema = z
  .union([
    z.array(RawAssetOptionSchema),
    z.object({ items: z.array(RawAssetOptionSchema) }).strict(),
  ])
  .transform((payload): MaintenanceAssetOption[] => {
    const rows = Array.isArray(payload) ? payload : payload.items;
    return rows.map((r) => ({
      ...(r.id != null ? { id: String(r.id) } : {}),
      name: r.name,
      category: r.category,
      location: r.locationWithinBranch?.trim() ?? r.location?.trim() ?? '',
      status: r.status,
    }));
  });

export const ManagerAssetsMaintenanceExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
  totalMatching: z.coerce.number().optional(),
  truncated: z.boolean().optional(),
}).strict();

export const ManagerAssetsMaintenanceKpisSchema = z.object({
  totalLogs: z.coerce.number().int().min(0),
  pendingCount: z.coerce.number().int().min(0),
  inProgressCount: z.coerce.number().int().min(0),
  completedCount: z.coerce.number().int().min(0),
  completedCostMinor: z.string(),
  currency: z.string().min(1),
}).strict();

export const ManagerAssetsMaintenanceDeleteSchema = z.object({
  id: z.string().optional(),
  deleted: z.boolean().optional(),
}).strict();

export type ManagerAssetsMaintenanceKpisResult = z.infer<typeof ManagerAssetsMaintenanceKpisSchema>;
export type ManagerAssetsMaintenanceExportCsvResult = z.infer<typeof ManagerAssetsMaintenanceExportCsvSchema>;
export type ManagerAssetsMaintenanceDeleteResult = z.infer<typeof ManagerAssetsMaintenanceDeleteSchema>;
