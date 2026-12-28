import { z } from 'zod';

export const PayrollStatusSchema = z.enum(['DISBURSED', 'PENDING', 'ON_HOLD']);
export type PayrollStatus = z.infer<typeof PayrollStatusSchema>;

export const PaymentMethodSchema = z.enum(['BANK_TRANSFER', 'UPI', 'CASH']);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const BankDetailsSchema = z.object({
  accountNoMasked: z.string(),
  ifsc: z.string(),
  bankName: z.string(),
});
export type BankDetails = z.infer<typeof BankDetailsSchema>;

export const AttendanceStatsSchema = z.object({
  totalWorkingDays: z.number(),
  presentDays: z.number(),
  absentDays: z.number(),
  leavesTaken: z.number(),
});
export type AttendanceStats = z.infer<typeof AttendanceStatsSchema>;

export const StaffSalaryRecordSchema = z.object({
  id: z.string(),
  staffId: z.string(),
  staffName: z.string(),
  staffPhone: z.string().nullable().optional(),
  role: z.string(),
  branchId: z.string(),
  branchName: z.string(),
  month: z.string(),
  baseSalary: z.number(),
  allowances: z.number(),
  deductions: z.number(),
  advanceSalaryDeduction: z.number().optional().default(0),
  suggestedLop: z.number().optional(),
  netPayable: z.number(),
  currency: z.string().optional(),
  status: PayrollStatusSchema,
  disbursedAt: z.string().nullable(),
  paymentMethod: PaymentMethodSchema.nullable(),
  transactionRef: z.string().nullable(),
  bankDetails: BankDetailsSchema,
  attendanceStats: AttendanceStatsSchema,
});
export type StaffSalaryRecord = z.infer<typeof StaffSalaryRecordSchema>;

export const DisburseSalaryInputSchema = z.object({
  payrollId: z.string().min(1, 'Payroll record ID is required'),
  paymentMethod: PaymentMethodSchema,
  transactionRef: z.string().min(2, 'Transaction reference/UTR is required'),
  notes: z.string().optional(),
});
export type DisburseSalaryInput = z.infer<typeof DisburseSalaryInputSchema>;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DECIMAL_PATTERN = /^\d+(?:\.\d{1,2})?$/;

function isPositiveDecimal(val: string): boolean {
  const t = val.trim();
  if (!DECIMAL_PATTERN.test(t)) return false;
  const [w = '0', f = ''] = t.split('.');
  return BigInt(w) * 100n + BigInt(f.padEnd(2, '0')) > 0n;
}

export const CreatePayrollInputSchema = z.object({
  branchId: z.string().trim().regex(UUID_PATTERN, 'Select a valid branch.'),
  staffId: z.string().trim().regex(UUID_PATTERN, 'Select a valid staff member.'),
  payrollMonth: z.string().trim().regex(MONTH_PATTERN, 'Payroll month must be YYYY-MM.'),
  baseSalary: z.string().trim().refine(isPositiveDecimal, 'Enter a valid positive base salary (max 2 decimals).'),
  allowances: z.string().trim().refine((v) => v === '' || DECIMAL_PATTERN.test(v), 'Enter a valid non-negative amount (max 2 decimals).'),
  deductions: z.string().trim().refine((v) => v === '' || DECIMAL_PATTERN.test(v), 'Enter a valid non-negative amount (max 2 decimals).'),
  advance: z.string().trim().refine((v) => v === '' || DECIMAL_PATTERN.test(v), 'Enter a valid non-negative amount (max 2 decimals).'),
  currency: z.string().trim().regex(/^[A-Za-z]{3}$/, 'Use a 3-letter ISO currency code.'),
});
export type CreatePayrollInput = z.infer<typeof CreatePayrollInputSchema>;

