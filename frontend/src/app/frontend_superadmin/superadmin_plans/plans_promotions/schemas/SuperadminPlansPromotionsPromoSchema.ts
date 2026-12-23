// FLOW: Feature form/API boundary -> superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema.ts -> parsed/validated input -> typed feature action.
/** Responsibility: Runtime Zod validation schemas for plans_promotions forms, DTOs, summary, and plan targeting options. */
import { z } from 'zod';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DECIMAL_TWO_RE = /^\d+(?:\.\d{1,2})?$/;

function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export const SuperadminBillingPromoExpirySchema = z
  .string({ message: 'SUPERADMIN_BILLING.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
  .trim()
  .refine((value) => value === '' || isValidCalendarDate(value), 'SUPERADMIN_BILLING.VALIDATION.ENTER_A_VALID_CALENDAR_DATE');

export const SuperadminBillingPromoSchema = z
  .object({
    code: z
      .string({ message: 'SUPERADMIN_BILLING.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .min(3, 'SUPERADMIN_BILLING.VALIDATION.USE_AT_LEAST_3_CHARACTERS')
      .max(32, 'SUPERADMIN_BILLING.VALIDATION.USE_AT_MOST_32_CHARACTERS')
      .transform((value) => value.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9][A-Z0-9_-]*$/, 'SUPERADMIN_BILLING.VALIDATION.USE_UPPERCASE_LETTERS_NUMBERS_UNDERSCORES_OR_HYPHENS')),
    discountKind: z.enum(['PERCENT', 'FIXED']),
    discountValue: z
      .string({ message: 'SUPERADMIN_BILLING.VALIDATION.ENTER_A_VALID_TEXT_VALUE' })
      .trim()
      .min(1, 'SUPERADMIN_BILLING.VALIDATION.DISCOUNT_VALUE_REQUIRED')
      .max(16, 'SUPERADMIN_BILLING.VALIDATION.DISCOUNT_VALUE_IS_TOO_LONG'),
    description: z
      .string()
      .trim()
      .max(500, 'SUPERADMIN_BILLING.VALIDATION.DESCRIPTION_TOO_LONG'),
    expiry: SuperadminBillingPromoExpirySchema,
    maxUses: z
      .number({ message: 'SUPERADMIN_BILLING.VALIDATION.ENTER_A_VALID_NUMBER' })
      .int('SUPERADMIN_BILLING.VALIDATION.MAXIMUM_USES_MUST_BE_A_WHOLE_NUMBER')
      .positive('SUPERADMIN_BILLING.VALIDATION.MAXIMUM_USES_MUST_BE_GREATER_THAN_ZERO')
      .max(1_000_000, 'SUPERADMIN_BILLING.VALIDATION.MAXIMUM_USES_TOO_LARGE'),
    applicablePlanIds: z.array(z.string().uuid()).max(100),
  }, { message: 'SUPERADMIN_BILLING.VALIDATION.PROVIDE_VALID_FORM_DATA' })
  .superRefine((data, ctx) => {
    const raw = data.discountValue.trim();
    if (!DECIMAL_TWO_RE.test(raw)) {
      ctx.addIssue({ code: 'custom', path: ['discountValue'], message: 'SUPERADMIN_BILLING.VALIDATION.DISCOUNT_VALUE_INVALID_FORMAT' });
      return;
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num <= 0) {
      ctx.addIssue({ code: 'custom', path: ['discountValue'], message: 'SUPERADMIN_BILLING.VALIDATION.DISCOUNT_VALUE_POSITIVE' });
      return;
    }
    if (data.discountKind === 'PERCENT' && num > 100) {
      ctx.addIssue({ code: 'custom', path: ['discountValue'], message: 'SUPERADMIN_BILLING.VALIDATION.DISCOUNT_PERCENT_RANGE' });
    }
    if (data.discountKind === 'FIXED' && num > 10_000_000) {
      ctx.addIssue({ code: 'custom', path: ['discountValue'], message: 'SUPERADMIN_BILLING.VALIDATION.DISCOUNT_FLAT_RANGE' });
    }
  });

export type SuperadminBillingPromoFormValues = z.infer<typeof SuperadminBillingPromoSchema>;

export const PromotionsItemDtoSchema = z.object({
  id: z.string(),
  code: z.string(),
  description: z.string().nullable().optional().transform((v) => v ?? null),
  active: z.boolean(),
  discountKind: z.enum(['PERCENT', 'FIXED', 'PERCENTAGE', 'FIXED_MINOR']),
  discountAmountMinor: z.string().nullable().optional().transform((v) => v ?? null),
  currency: z.string().nullable().optional().transform((v) => v ?? null),
  discountPercent: z.union([z.string(), z.number()]).nullable().optional().transform((v) => v ?? null),
  expiresAt: z.string().nullable().optional().transform((v) => v ?? null),
  maxUses: z.number().nullable().optional().transform((v) => v ?? null),
  applicablePlanIds: z.array(z.string().uuid()).nullable().optional().transform((v) => v ?? null),
  usesCount: z.number().optional().default(0),
  status: z.string().optional(),
  revision: z.number(),
});

export const PromotionsPaginationMetaSchema = z.object({
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

export const PromotionsCatalogSummarySchema = z.object({
  totalPromotions: z.number().int().min(0),
  activeCount: z.number().int().min(0),
  inactiveCount: z.number().int().min(0),
  expiredCount: z.number().int().min(0),
  totalUses: z.number().int().min(0),
  totalMaxUses: z.number().int().min(0),
});

export const PromotionPlanOptionSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  tierType: z.string().nullable().optional().transform((v) => v ?? null),
  currency: z.string(),
  monthlyMinor: z.string(),
});

export type PromotionsPaginationMeta = z.infer<typeof PromotionsPaginationMetaSchema>;
export type PromotionsCatalogSummary = z.infer<typeof PromotionsCatalogSummarySchema>;
export type PromotionPlanOption = z.infer<typeof PromotionPlanOptionSchema>;
