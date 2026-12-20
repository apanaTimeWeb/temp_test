// RESPONSIBILITY: Pure SQL-row-to-domain mapper and LIKE-pattern helper for accounting expenses (Rule 89, Rule 92).
// FLOW: ReadRepository | WriteRepository -> mapExpenseRow -> AdminAccountingExpenseDomain

import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';
import type {
  ExpenseCategoryRow,
  ExpenseRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-types/admin-accounting-expenses.types.js';

/** Escapes SQL LIKE wildcards so user search text matches literally. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/** Maps a raw PostgreSQL expense row into its pure domain model with UTC ISO timestamps. */
export function mapExpenseRow(r: ExpenseRow): AdminAccountingExpenseDomain {
  return {
    id: r.id,
    libraryId: r.library_id,
    branchId: r.branch_id,
    branchName: r.branch_name ?? '',
    expenseDate: r.expense_date,
    categoryId: r.category_id,
    categoryName: r.category_name,
    description: r.description,
    amountMinor: String(r.amount_minor),
    currency: r.currency,
    paidBy: r.paid_by,
    mode: r.mode,
    vendorName: r.vendor_name,
    voucherNo: r.voucher_no,
    receiptUrl: r.receipt_url,
    isPettyCashRequest: Boolean(r.is_petty_cash_request),
    requestedBy: r.requested_by,
    status: r.status,
    rejectionReason: r.rejection_reason,
    approvedBy: r.approved_by,
    approvedAt: r.approved_at ? (r.approved_at instanceof Date ? r.approved_at.toISOString() : String(r.approved_at)) : null,
    notes: r.notes,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  };
}

/** Maps a raw PostgreSQL expense category row into its pure domain model. */
export function mapExpenseCategoryRow(r: ExpenseCategoryRow): AdminAccountingExpenseCategoryDomain {
  return { id: r.id, libraryId: r.library_id, name: r.name, color: r.color };
}
