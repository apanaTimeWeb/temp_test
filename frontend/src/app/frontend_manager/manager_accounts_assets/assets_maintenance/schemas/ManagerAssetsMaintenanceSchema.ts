// RESPONSIBILITY: Zod form schema aligned to backend CreateManagerAssetMaintenanceDto bounds.
import {
  MANAGER_MAINTENANCE_LIMITS,
  MANAGER_MAINTENANCE_PRIORITIES,
  MANAGER_MAINTENANCE_TYPES,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';
import { z } from 'zod';

const MAX_MAJOR_COST = MANAGER_MAINTENANCE_LIMITS.COST_MINOR_MAX / 100;

export const managerAssetsMaintenanceOrderSchema = z.object({
  assetName: z.string().trim().min(1, 'Please select or enter a registered asset.'),
  issue: z
    .string()
    .trim()
    .min(MANAGER_MAINTENANCE_LIMITS.ISSUE_MIN, 'Issue description must be at least 3 characters.')
    .max(MANAGER_MAINTENANCE_LIMITS.ISSUE_MAX, 'Issue description must be 500 characters or fewer.'),
  vendor: z
    .string()
    .trim()
    .max(MANAGER_MAINTENANCE_LIMITS.VENDOR_MAX, 'Vendor name must be 120 characters or fewer.')
    .optional()
    .default(''),
  cost: z.preprocess(
    (val) => {
      if (val === '' || val === undefined || val === null) return 0;
      const num = Number(val);
      return Number.isNaN(num) ? -1 : num;
    },
    z
      .number({ invalid_type_error: 'Cost must be a valid number.' })
      .min(0, 'Estimated cost cannot be negative.')
      .max(MAX_MAJOR_COST, 'Estimated cost exceeds maximum allowed limit.'),
  ),
  scheduledDate: z
    .string()
    .trim()
    .min(1, 'Scheduled date is required.')
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Scheduled date must be in YYYY-MM-DD format.'),
  priority: z.enum(MANAGER_MAINTENANCE_PRIORITIES).optional().default('routine'),
  maintenanceType: z.enum(MANAGER_MAINTENANCE_TYPES).optional().default('preventive'),
});

export type ManagerAssetsMaintenanceOrderFormData = z.infer<typeof managerAssetsMaintenanceOrderSchema>;
