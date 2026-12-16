import { z } from 'zod';

export const billingRevenueKpiSummarySchema = z.object({
  monthlyCollectionsInr: z.coerce.number().optional(),
  annualRevenueInr: z.coerce.number().optional(),
  annualGstInr: z.coerce.number().optional(),
  overdue0To30Inr: z.coerce.number().optional(),
  overdue0To30Count: z.coerce.number().optional(),
  overdue31PlusInr: z.coerce.number().optional(),
  overdue31PlusCount: z.coerce.number().optional(),
});

export const billingOutstandingReportItemSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  libraryId: z.string().optional(),
  tenant: z.string().optional(),
  invoiceId: z.string().optional(),
  daysOverdue: z.coerce.number().optional(),
  outstandingAmount: z.coerce.number().optional(),
  amount: z.coerce.number().optional(),
  contact: z.string().optional(),
  phone: z.string().optional(),
  status: z.string().optional(),
  agingBucket: z.string().optional(),
});

export const billingOutstandingProjectionResponseSchema = z.object({
  items: z.array(billingOutstandingReportItemSchema).optional(),
  projection: z
    .object({
      items: z.array(billingOutstandingReportItemSchema).optional(),
    })
    .passthrough()
    .optional(),
  kpis: billingRevenueKpiSummarySchema.optional(),
});

export const billingLateFeeResponseSchema = z.object({
  invoiceId: z.string(),
  feeAmountInr: z.coerce.number(),
  updatedAmountInr: z.coerce.number().optional(),
  updatedBalanceDueInr: z.coerce.number().optional(),
});
