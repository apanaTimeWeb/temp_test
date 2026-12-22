// RESPONSIBILITY: Form validation schema for creating/registering a branch physical asset.
// DATA FLOW: AddModal (React Hook Form + zodResolver) -> DTO-aligned validation -> error keys for i18n.

import {
  MANAGER_ASSETS_REGISTER_CATEGORIES,
  MANAGER_ASSETS_REGISTER_LIMITS,
  MANAGER_ASSETS_REGISTER_STATUSES,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import { z } from 'zod';

const MAX_PURCHASE_MAJOR = MANAGER_ASSETS_REGISTER_LIMITS.COST_MINOR_MAX / 100;

export const managerAssetsRegisterAssetFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(MANAGER_ASSETS_REGISTER_LIMITS.NAME_MIN, 'validation_name_min')
    .max(MANAGER_ASSETS_REGISTER_LIMITS.NAME_MAX, 'validation_name_max'),
  category: z.enum(MANAGER_ASSETS_REGISTER_CATEGORIES, {
    errorMap: () => ({ message: 'validation_category_invalid' }),
  }),
  purchaseValue: z.preprocess(
    (val) => {
      if (val === '' || val === undefined || val === null) return 0;
      const num = Number(val);
      return Number.isNaN(num) ? -1 : num;
    },
    z
      .number({ invalid_type_error: 'validation_cost_invalid' })
      .positive('validation_cost_positive')
      .max(MAX_PURCHASE_MAJOR, 'validation_cost_max'),
  ),
  location: z
    .string()
    .trim()
    .min(1, 'validation_location_required')
    .max(MANAGER_ASSETS_REGISTER_LIMITS.LOCATION_MAX, 'validation_location_max'),
  purchaseDate: z
    .string()
    .trim()
    .min(1, 'validation_date_required')
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'validation_date_format'),
  status: z.enum(MANAGER_ASSETS_REGISTER_STATUSES).default('active'),
  vendorName: z
    .string()
    .trim()
    .max(MANAGER_ASSETS_REGISTER_LIMITS.VENDOR_NAME_MAX, 'validation_vendor_max')
    .optional(),
  serialNumber: z
    .string()
    .trim()
    .max(MANAGER_ASSETS_REGISTER_LIMITS.SERIAL_NUMBER_MAX, 'validation_serial_max')
    .optional(),
  notes: z
    .string()
    .trim()
    .max(MANAGER_ASSETS_REGISTER_LIMITS.NOTES_MAX, 'validation_notes_max')
    .optional(),
});

export type ManagerAssetsRegisterAssetFormData = z.infer<typeof managerAssetsRegisterAssetFormSchema>;
