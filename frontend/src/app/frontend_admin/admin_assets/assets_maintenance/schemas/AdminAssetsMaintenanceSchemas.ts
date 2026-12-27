// RESPONSIBILITY: Zod runtime validation schemas for admin assets maintenance API payloads.
// FLOW: api/ | tests/ -> AdminAssetsMaintenanceSchemas.ts

import {
  ADMIN_MAINTENANCE_PRIORITIES,
  ADMIN_MAINTENANCE_STATUSES,
  ADMIN_MAINTENANCE_TYPES,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/constants/admin_assets_maintenance.constants';
import { z } from 'zod';

export const AdminAssetMaintenanceLogSchema = z.object({
  id: z.string(),
  libraryId: z.string(),
  branchId: z.string(),
  branchName: z.string().nullable().default(null),
  assetId: z.string(),
  assetCode: z.string().nullable().default(null),
  assetName: z.string().nullable().default(null),
  expenseId: z.string().nullable().default(null),
  issue: z.string(),
  reportedDate: z.string(),
  scheduledDate: z.string().nullable().default(null),
  completedDate: z.string().nullable().default(null),
  vendorName: z.string().nullable().default(null),
  costMinor: z.string().regex(/^\d+$/).default('0'),
  currency: z.string().min(1).default('INR'),
  status: z.enum(ADMIN_MAINTENANCE_STATUSES),
  priority: z.enum(ADMIN_MAINTENANCE_PRIORITIES).default('ROUTINE'),
  maintenanceType: z.enum(ADMIN_MAINTENANCE_TYPES).default('PREVENTIVE'),
  autoPostToExpenses: z.boolean().default(false),
  expensePaymentSource: z.enum(['PETTY_CASH', 'BANK_DIRECT']).nullable().default(null),
  revision: z.number().int().nonnegative().default(0),
  createdAt: z.string().default(''),
  updatedAt: z.string().default(''),
});

export const AdminAssetMaintenanceListSchema = z.array(AdminAssetMaintenanceLogSchema);

export const AdminAssetMaintenanceKpisSchema = z.object({
  totalLogs: z.number().int().nonnegative(),
  pendingCount: z.number().int().nonnegative(),
  inProgressCount: z.number().int().nonnegative(),
  completedCount: z.number().int().nonnegative(),
  completedCostMinor: z.string().regex(/^\d+$/).default('0'),
  currency: z.string().min(1).default('INR'),
});
