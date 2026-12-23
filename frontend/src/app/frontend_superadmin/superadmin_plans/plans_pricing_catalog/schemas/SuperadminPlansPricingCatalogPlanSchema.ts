// FLOW: Feature form/API boundary -> superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Superadmin Subscriptions Plan Schema; defines runtime validation for the named module contract. */
import { z } from 'zod';

export const SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA = z.object({
  name: z.string({ message: "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_TEXT_VALUE" }).trim().min(1, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.PLAN_NAME_IS_REQUIRED").max(60, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.PLAN_NAME_MUST_BE_60_CHARACTERS_OR_FEWER"),
  price: z.number({ message: "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_NUMBER" }).finite("SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_PRICE").positive("SUPERADMIN_SUBSCRIPTIONS.VALIDATION.PRICE_MUST_BE_GREATER_THAN_ZERO").max(1_000_000, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.PRICE_EXCEEDS_THE_ALLOWED_PREVIEW_LIMIT"),
  priceHalfYearly: z.number({ message: "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_NUMBER" }).finite("SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_PRICE").positive("SUPERADMIN_SUBSCRIPTIONS.VALIDATION.PRICE_MUST_BE_GREATER_THAN_ZERO").max(5_000_000, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.PRICE_EXCEEDS_THE_ALLOWED_PREVIEW_LIMIT").optional(),
  priceAnnual: z.number({ message: "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_NUMBER" }).finite("SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_PRICE").positive("SUPERADMIN_SUBSCRIPTIONS.VALIDATION.PRICE_MUST_BE_GREATER_THAN_ZERO").max(10_000_000, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.PRICE_EXCEEDS_THE_ALLOWED_PREVIEW_LIMIT").optional(),
  branches: z.number({ message: "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_NUMBER" }).int("SUPERADMIN_SUBSCRIPTIONS.VALIDATION.BRANCH_LIMIT_MUST_BE_A_WHOLE_NUMBER").min(1, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.AT_LEAST_ONE_BRANCH_IS_REQUIRED").max(10_000, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.BRANCH_LIMIT_EXCEEDS_THE_PREVIEW_LIMIT"),
  members: z.number({ message: "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_NUMBER" }).int("SUPERADMIN_SUBSCRIPTIONS.VALIDATION.MEMBER_LIMIT_MUST_BE_A_WHOLE_NUMBER").min(1, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.AT_LEAST_ONE_MEMBER_IS_REQUIRED").max(10_000_000, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.MEMBER_LIMIT_EXCEEDS_THE_PREVIEW_LIMIT"),
  storage: z.string({ message: "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.ENTER_A_VALID_TEXT_VALUE" }).trim().max(40, "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.STORAGE_LIMIT_MUST_BE_40_CHARACTERS_OR_FEWER").optional(),
  adminUsers: z.number().int().min(1).max(1000).optional(),
  staffUsers: z.number().int().min(1).max(5000).optional(),
  seatLimit: z.number().int().min(0).max(1_000_000).optional(),
  lockerLimit: z.number().int().min(0).max(1_000_000).optional(),
  smsCredits: z.number().int().min(0).max(1_000_000).optional(),
  whatsappCredits: z.number().int().min(0).max(1_000_000).optional(),
  apiAccess: z.boolean().optional(),
  exportAccess: z.boolean().optional(),
  advancedReports: z.boolean().optional(),
  backupPolicy: z.enum(['Daily', 'Weekly', 'Realtime']).optional(),
  supportLevel: z.enum(['Standard', 'Priority', 'Dedicated 24/7']).optional(),
  freeTrial: z.boolean().optional(),
  trialDays: z.number().int().min(0).max(90).optional(),
  tierType: z.enum(['Starter', 'Professional', 'Enterprise', 'Custom']).optional(),
  isPopular: z.boolean().optional(),
  active: z.boolean().optional(),
}, { message: "SUPERADMIN_SUBSCRIPTIONS.VALIDATION.PROVIDE_VALID_FORM_DATA" }).superRefine((val, ctx) => {
  if (val.freeTrial && (typeof val.trialDays !== 'number' || !Number.isInteger(val.trialDays) || val.trialDays < 1 || val.trialDays > 90)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['trialDays'],
      message: 'SUPERADMIN_SUBSCRIPTIONS.VALIDATION.TRIAL_DAYS_REQUIRED',
    });
  }
});

export const PricingCatalogPlanDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  currency: z.string(),
  monthlyMinor: z.string(),
  halfYearlyMinor: z.string().nullable().optional().transform((v) => v ?? null),
  yearlyMinor: z.string().nullable().optional().transform((v) => v ?? null),
  branchLimit: z.number().nullable().optional().transform((v) => v ?? null),
  memberLimit: z.number().nullable().optional().transform((v) => v ?? null),
  adminLimit: z.number().nullable().optional().transform((v) => v ?? null),
  staffLimit: z.number().nullable().optional().transform((v) => v ?? null),
  seatLimit: z.number().nullable().optional().transform((v) => v ?? null),
  lockerLimit: z.number().nullable().optional().transform((v) => v ?? null),
  smsCredits: z.number().nullable().optional().transform((v) => v ?? null),
  whatsappCredits: z.number().nullable().optional().transform((v) => v ?? null),
  storageLimitBytes: z.string().nullable().optional().transform((v) => v ?? null),
  apiAccess: z.boolean().nullable().optional().transform((v) => v ?? null),
  exportAccess: z.boolean().nullable().optional().transform((v) => v ?? null),
  advancedReports: z.boolean().nullable().optional().transform((v) => v ?? null),
  freeTrial: z.boolean().nullable().optional().transform((v) => v ?? null),
  trialDays: z.number().nullable().optional().transform((v) => v ?? null),
  backupPolicy: z.string().nullable().optional().transform((v) => v ?? null),
  supportLevel: z.string().nullable().optional().transform((v) => v ?? null),
  tierType: z.string().nullable().optional().transform((v) => v ?? null),
  isPopular: z.boolean(),
  active: z.boolean(),
  revision: z.number(),
});

export const PricingCatalogPaginationMetaSchema = z.object({
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

export const PricingCatalogSummarySchema = z.object({
  totalPlans: z.number().int().min(0),
  activePlans: z.number().int().min(0),
  popularPlanName: z.string().nullable().optional().transform((v) => v ?? null),
  minMonthlyMinor: z.string().nullable().optional().transform((v) => v ?? null),
  maxMemberLimit: z.number().int().min(0).nullable().optional().transform((v) => v ?? null),
  maxMemberTierType: z.enum(['STARTER', 'PROFESSIONAL', 'ENTERPRISE', 'CUSTOM']).nullable().optional().transform((v) => v ?? null),
  halfYearlyDiscountMinPct: z.number().int().min(0).max(99).nullable().optional().transform((v) => v ?? null),
  halfYearlyDiscountMaxPct: z.number().int().min(0).max(99).nullable().optional().transform((v) => v ?? null),
  yearlyDiscountMinPct: z.number().int().min(0).max(99).nullable().optional().transform((v) => v ?? null),
  yearlyDiscountMaxPct: z.number().int().min(0).max(99).nullable().optional().transform((v) => v ?? null),
  activeSubscriberCounts: z.record(z.string(), z.number().int().min(0)).default({}),
});

export type PricingCatalogPaginationMeta = z.infer<typeof PricingCatalogPaginationMetaSchema>;
export type PricingCatalogSummary = z.infer<typeof PricingCatalogSummarySchema>;
