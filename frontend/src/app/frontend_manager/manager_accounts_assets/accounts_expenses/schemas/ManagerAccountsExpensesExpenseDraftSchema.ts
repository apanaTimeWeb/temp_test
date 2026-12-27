// RESPONSIBILITY: Zod validation schemas aligned to backend CreateManagerExpenseDto bounds.
import {
  MANAGER_ACCOUNTING_EXPENSE_CATEGORIES,
  MANAGER_ACCOUNTING_PAYMENT_MODES,
  MANAGER_EXPENSE_SOURCES,
  MANAGER_EXPENSES_LIMITS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import { z } from 'zod';

const MAX_MAJOR_AMOUNT = MANAGER_EXPENSES_LIMITS.AMOUNT_MINOR_MAX / 100;

function isValidPositiveCurrencyInput(value: string): boolean {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return false;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= MAX_MAJOR_AMOUNT;
}

/** Local draft validation aligned with backend DTO field limits. */
export const managerAccountingExpenseDraftSchema = z.object({
  date: z.string().trim().min(1, 'validation_date_required'),
  category: z.enum(MANAGER_ACCOUNTING_EXPENSE_CATEGORIES),
  description: z
    .string()
    .trim()
    .min(1, 'validation_description_required')
    .max(MANAGER_EXPENSES_LIMITS.DESCRIPTION_MAX, 'validation_description_too_long'),
  amount: z
    .string()
    .trim()
    .min(1, 'validation_amount_required')
    .refine(isValidPositiveCurrencyInput, 'validation_amount_invalid'),
  paidBy: z
    .string()
    .trim()
    .min(1, 'validation_paid_by_required')
    .max(MANAGER_EXPENSES_LIMITS.PAID_BY_MAX, 'validation_paid_by_too_long'),
  mode: z.enum(MANAGER_ACCOUNTING_PAYMENT_MODES),
  notes: z.string().max(MANAGER_EXPENSES_LIMITS.NOTES_MAX, 'validation_notes_too_long'),
});

export type ManagerAccountsExpensesExpenseDraft = z.infer<typeof managerAccountingExpenseDraftSchema>;

/** Modal create-expense schema returning i18n keys for all validation messages. */
export const managerAccountsExpensesAddExpenseModalSchema = z.object({
  expenseDate: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v),
      'validation_date_required',
    )
    .optional()
    .default(''),
  category: z
    .string()
    .trim()
    .min(1, 'validation_category_required')
    .max(MANAGER_EXPENSES_LIMITS.CATEGORY_NAME_MAX, 'validation_category_too_long'),
  description: z
    .string()
    .trim()
    .min(1, 'validation_description_required')
    .max(MANAGER_EXPENSES_LIMITS.DESCRIPTION_MAX, 'validation_description_too_long'),
  amount: z
    .string()
    .trim()
    .min(1, 'validation_amount_required')
    .refine(isValidPositiveCurrencyInput, 'validation_amount_invalid'),
  mode: z.enum(MANAGER_ACCOUNTING_PAYMENT_MODES),
  source: z.enum(MANAGER_EXPENSE_SOURCES).optional().default('petty_cash'),
  paidBy: z
    .string()
    .trim()
    .max(MANAGER_EXPENSES_LIMITS.PAID_BY_MAX, 'validation_paid_by_too_long')
    .optional()
    .default(''),
  voucherNo: z
    .string()
    .trim()
    .max(MANAGER_EXPENSES_LIMITS.VOUCHER_NO_MAX, 'validation_voucher_too_long')
    .optional()
    .default(''),
  vendorName: z
    .string()
    .trim()
    .max(MANAGER_EXPENSES_LIMITS.VENDOR_NAME_MAX, 'validation_field_invalid')
    .optional()
    .default(''),
  receiptUrl: z
    .string()
    .trim()
    .max(MANAGER_EXPENSES_LIMITS.RECEIPT_URL_MAX, 'validation_field_invalid')
    .refine(
      (v) => v === '' || /^(https?:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>\\]*)$/i.test(v),
      'validation_field_invalid',
    )
    .optional()
    .default(''),
  notes: z
    .string()
    .trim()
    .max(MANAGER_EXPENSES_LIMITS.NOTES_MAX, 'validation_notes_too_long')
    .optional()
    .default(''),
});

export type ManagerAccountsExpensesAddExpenseModalFormData = z.infer<
  typeof managerAccountsExpensesAddExpenseModalSchema
>;
