// RESPONSIBILITY: Typed domain-persistence mapper for admin-accounting-expenses (Rule 89).
// FLOW: repository -> AdminAccountingExpensesMapper -> AdminAccountingExpenseDomain

import type { AdminAccountingExpenseDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';
import type { AdminAccountingExpensesExpenseEntity } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-expense.entity.js';

export class AdminAccountingExpensesMapper {
  /** Maps an ORM expense entity into its framework-free domain representation. */
  static toDomain(entity: AdminAccountingExpensesExpenseEntity): AdminAccountingExpenseDomain {
    return {
      id: entity.id,
      libraryId: entity.libraryId,
      branchId: entity.branchId,
      expenseDate: entity.expenseDate,
      categoryId: entity.categoryId,
      categoryName: entity.categoryName,
      description: entity.description,
      amountMinor: String(entity.amountMinor),
      currency: entity.currency,
      paidBy: entity.paidBy,
      mode: entity.mode,
      vendorName: entity.vendorName,
      voucherNo: entity.voucherNo,
      receiptUrl: entity.receiptUrl,
      isPettyCashRequest: Boolean(entity.isPettyCashRequest),
      requestedBy: entity.requestedBy,
      status: entity.status,
      rejectionReason: entity.rejectionReason,
      approvedBy: entity.approvedBy,
      approvedAt: entity.approvedAt ? entity.approvedAt.toISOString() : null,
      notes: entity.notes,
      createdAt: entity.createdAt instanceof Date ? entity.createdAt.toISOString() : String(entity.createdAt),
    };
  }
}
