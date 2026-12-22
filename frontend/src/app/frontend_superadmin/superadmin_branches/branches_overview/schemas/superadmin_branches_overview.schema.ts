// RESPONSIBILITY: Zod validation schemas for Superadmin Branch Management forms and actions.
import { z } from 'zod';
import {
  isValidBranchWeeklyHolidays,
  isValidBranchWorkingHours,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_schedule_utils';

export const SuperadminBranchCreateSchema = z.object({
  name: z.string().min(3, 'Branch name must be at least 3 characters').max(100, 'Branch name cannot exceed 100 characters'),
  code: z.string().min(2, 'Branch code must be at least 2 characters').max(12, 'Branch code cannot exceed 12 characters').regex(/^[A-Z0-9_-]+$/, 'Code must contain uppercase letters, numbers, or dashes'),
  libraryId: z.string().min(1, 'Please select a parent library account'),
  city: z.string().min(2, 'City is required'),
  address: z.string().min(5, 'Valid street address is required'),
  capacity: z.number().int().min(10, 'Minimum capacity is 10 seats').max(5000, 'Maximum capacity is 5000 seats'),
  shifts: z.number().int().min(1, 'At least 1 daily shift is required').max(6, 'Maximum 6 daily shifts allowed'),
  managerName: z.string().min(2, 'Branch manager name is required'),
  managerPhone: z.string().min(10, 'Valid 10-digit mobile number is required'),
  managerEmail: z.string().email('Valid email address is required'),
  openingDate: z.string().min(1, 'Opening date is required'),
  workingHours: z
    .string()
    .trim()
    .min(1, 'Working hours are required')
    .max(80, 'Working hours cannot exceed 80 characters')
    .refine(
      isValidBranchWorkingHours,
      'Working hours must be 24x7 or a valid time range (e.g. 06:00 AM - 10:00 PM)',
    ),
  weeklyHolidays: z
    .string()
    .trim()
    .max(80, 'Weekly holidays cannot exceed 80 characters')
    .refine(
      isValidBranchWeeklyHolidays,
      'Weekly holidays must be "None" or 1–6 unique weekdays',
    )
    .optional(),
  status: z.enum(['active', 'suspended', 'deactivated', 'closed']).default('active'),
  allowedModules: z.array(z.string()).default(['catalog', 'circulation', 'seats', 'fees']),
});

export type SuperadminBranchCreateFormValues = z.infer<typeof SuperadminBranchCreateSchema>;

export const SuperadminBranchTransferManagerSchema = z.object({
  branchId: z.string().min(1, 'Branch ID is required'),
  newManagerName: z.string().min(2, 'New manager name is required'),
  newManagerEmail: z.string().email('Valid email is required'),
  newManagerPhone: z.string().min(10, 'Valid phone number is required'),
  reason: z.string().min(5, 'Mandatory audit justification is required (min 5 characters)'),
});

export type SuperadminBranchTransferManagerFormValues = z.infer<typeof SuperadminBranchTransferManagerSchema>;

export const SuperadminBranchCloseSafetySchema = z.object({
  branchId: z.string().min(1, 'Branch ID is required'),
  memberDues: z.number().max(0, 'All member dues must be settled (₹0) before closing'),
  closureNotes: z.string().min(5, 'Mandatory closure reason and archival justification required'),
});

export type SuperadminBranchCloseSafetyFormValues = z.infer<typeof SuperadminBranchCloseSafetySchema>;
