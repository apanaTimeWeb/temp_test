import type { AdminPlansStatus } from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import { ADMIN_PLANS_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import type { AdminPlansPlanAmountUnit } from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { z } from 'zod';


const AdminPlansApiPlanSchema = z.object({
  id: z.union([z.string().trim().min(1), z.number().finite()]),
  name: z.string().trim().min(1).max(120),
  price: z.number().finite().nonnegative().optional(),
  priceMinor: z.union([z.string(), z.number()]).optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).optional(),
  currencyCode: z.string().regex(/^[A-Z]{3}$/).optional(),
  amountUnit: z.enum(['minor', 'major']).optional(),
  durationInDays: z.number().int().positive().safe().optional(),
  durationDays: z.number().int().positive().safe().optional(),
  durationLabel: z.string().optional(),
  features: z.array(z.string().trim().min(1)).optional(),
  shiftRatesMinor: z.record(z.string(), z.number()).nullable().optional(),
  multiShiftDiscount: z.string().nullable().optional(),
  branchApplicability: z.string().nullable().optional(),
  applicableShiftIds: z.array(z.string()).optional(),
  shiftSelectionMode: z.enum(['ALL_SHIFTS', 'ANY_ONE', 'ALL_COMBO', 'ANY_SUBSET']).optional(),
  comparePriceMinor: z.union([z.string(), z.number()]).nullable().optional(),
  isActive: z.boolean().optional(),
  status: z.string().optional(),
  subscribers: z.number().int().nonnegative().safe().optional(),
}).passthrough();

export const AdminPlansApiResponseSchema = z.array(AdminPlansApiPlanSchema);

/**
 * Frontend-only validation for the Admin Plans form.
 * The schema validates user-entered plan drafts; persistence is owned by the page and only simulated in explicit local demo mode.
 */
export const ADMIN_PLAN_SHIFT_MODES = ['ALL_SHIFTS', 'ANY_ONE', 'ALL_COMBO', 'ANY_SUBSET'] as const;
export type AdminPlanShiftSelectionMode = (typeof ADMIN_PLAN_SHIFT_MODES)[number];

export const AdminPlansFormSchema = z.object({
  name: z.string().trim().min(2, 'VALIDATION.NAME_TOO_SHORT').max(80, 'VALIDATION.NAME_TOO_LONG'),
  price: z.string().trim()
    .min(1, 'VALIDATION.PRICE_REQUIRED')
    .refine((value) => value.length > 0 && Number.isFinite(Number(value)) && Number(value) >= 0, 'VALIDATION.PRICE_INVALID'),
  comparePrice: z.string().trim().optional(),
  duration: z.string().trim().min(1, 'VALIDATION.DURATION_REQUIRED').max(40, 'VALIDATION.DURATION_TOO_LONG'),
  durationDays: z.string().trim()
    .min(1, 'VALIDATION.DURATION_DAYS_REQUIRED')
    .refine((value) => /^\d+$/.test(value) && Number(value) >= 1 && Number.isSafeInteger(Number(value)), 'VALIDATION.DURATION_DAYS_INVALID'),
  features: z.string().max(4000, 'VALIDATION.FEATURES_TOO_LONG'),
  branchApplicability: z.string().optional(),
  applicableShiftIds: z.array(z.string()).optional(),
  shiftSelectionMode: z.enum(ADMIN_PLAN_SHIFT_MODES).optional(),
  morningRate: z.string().optional(),
  afternoonRate: z.string().optional(),
  eveningRate: z.string().optional(),
  nightRate: z.string().optional(),
  fullDayRate: z.string().optional(),
  multiShiftDiscount: z.string().optional(),
}).superRefine((data, ctx) => {
  const rawCompare = data.comparePrice?.trim();
  if (!rawCompare) return;
  const priceNum = Number(data.price);
  const compareNum = Number(rawCompare);
  if (!Number.isFinite(compareNum) || compareNum < 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['comparePrice'], message: 'VALIDATION.PRICE_INVALID' });
    return;
  }
  if (Number.isFinite(priceNum) && compareNum < priceNum) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['comparePrice'], message: 'VALIDATION.COMPARE_PRICE_TOO_LOW' });
  }
});

export type AdminPlansFormValues = z.infer<typeof AdminPlansFormSchema>;


// API/domain record type adjacent to its canonical Zod schema.


export interface AdminPlansPlan {
  id: string;
  name: string;
  price: number;
  comparePrice?: number | null;
  currencyCode?: string;
  amountUnit?: AdminPlansPlanAmountUnit;
  duration: string;
  durationDays: number;
  features: string[];
  status: AdminPlansStatus;
  subscribers: number;
  branchApplicability?: string;
  applicableShiftIds?: string[];
  shiftSelectionMode?: AdminPlanShiftSelectionMode;
  morningRate?: string;
  afternoonRate?: string;
  eveningRate?: string;
  nightRate?: string;
  fullDayRate?: string;
  multiShiftDiscount?: string;
}

export interface AdminPlanShiftOption {
  id: string;
  branchId: string;
  branchName: string | null;
  name: string;
  startTime: string;
  endTime: string;
  monthlyPriceMinor: string;
  active: boolean;
}
