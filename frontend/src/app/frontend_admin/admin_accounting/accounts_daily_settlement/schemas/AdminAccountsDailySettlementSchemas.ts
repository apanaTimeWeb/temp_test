// schemas/AdminAccountsDailySettlementSchemas.ts
import { z } from 'zod';

export const SettlementStatusSchema = z.enum(['PENDING_APPROVAL', 'APPROVED', 'DISCREPANCY_FLAGGED']);

export const DailySettlementRecordSchema = z.object({
  id: z.string().min(1),
  date: z.string(),
  branchId: z.string().min(1),
  branchName: z.string(),
  shiftName: z.string(),
  managerId: z.string(),
  managerName: z.string(),
  currency: z.string().trim().regex(/^[A-Z]{3}$/).optional().default('INR'),
  openingCash: z.number().int().nonnegative(),
  cashCollected: z.number().int().nonnegative(),
  upiCollected: z.number().int().nonnegative(),
  expensesPaid: z.number().int().nonnegative(),
  expectedClosingCash: z.number().int(),
  actualHandoverCash: z.number().int().nonnegative(),
  difference: z.number().int(),
  bankDepositSlipUrl: z.string().nullable().optional(),
  bankReferenceNumber: z.string().nullable().optional(),
  managerNotes: z.string().nullable().optional(),
  adminNotes: z.string().nullable().optional(),
  status: SettlementStatusSchema,
  discrepancyReason: z.string().nullable().optional(),
  resolutionAction: z.enum(['DEDUCT_SALARY', 'CARRY_FORWARD', 'IMMEDIATE_DEPOSIT', 'WRITE_OFF']).nullable().optional(),
  resolutionNotes: z.string().nullable().optional(),
  createdAt: z.string(),
  approvedAt: z.string().nullable().optional(),
  approvedBy: z.string().nullable().optional(),
});

export const DailySettlementCurrencyKpiSchema = z.object({
  currency: z.string().trim().regex(/^[A-Z]{3}$/),
  totalSettlements: z.number().int().nonnegative(),
  pendingApprovalCount: z.number().int().nonnegative(),
  approvedCount: z.number().int().nonnegative(),
  discrepancyCount: z.number().int().nonnegative(),
  expectedCashToday: z.number().int(),
  clearedCashToday: z.number().int(),
  pendingHandoverAmount: z.number().int(),
  discrepancyShortageAmount: z.number().int(),
  discrepancySurplusAmount: z.number().int(),
});

export const DailySettlementKpiSummarySchema = z.object({
  expectedCashToday: z.number().int(),
  clearedCashToday: z.number().int(),
  pendingHandoverAmount: z.number().int(),
  discrepancyShortageAmount: z.number().int(),
  discrepancySurplusAmount: z.number().int().optional(),
  totalPendingCount: z.number().int().nonnegative(),
  totalFlaggedCount: z.number().int().nonnegative(),
  currency: z.string().trim().regex(/^[A-Z]{3}$/).optional(),
  byCurrency: z.array(DailySettlementCurrencyKpiSchema).optional(),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  timezone: z.string().optional(),
  dateScope: z.object({
    mode: z.enum(['today', 'range', 'all']),
    startDate: z.string().nullable(),
    endDate: z.string().nullable(),
  }).optional(),
});

export const ApproveSettlementFormSchema = z.object({
  adminNotes: z.string().max(2000, 'Notes cannot exceed 2000 characters').optional(),
  verifiedCashAmount: z.number({ required_error: 'Verified cash amount is required' }).int('Amount must be a whole minor-unit integer').nonnegative('Amount must be non-negative'),
});

export const FlagDiscrepancyFormSchema = z.object({
  discrepancyReason: z.string().min(3, 'Reason must be at least 3 characters').max(120, 'Reason cannot exceed 120 characters'),
  adminNotes: z.string().min(5, 'Detailed audit notes are required for discrepancy flagging').max(2000, 'Notes cannot exceed 2000 characters'),
});

