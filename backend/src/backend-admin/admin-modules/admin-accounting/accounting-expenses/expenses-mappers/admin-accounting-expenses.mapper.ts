// RESPONSIBILITY: Typed domain-persistence mapper for admin-accounting-expenses (Rule 89).
// FLOW: repository -> AdminAccountingExpensesMapper -> AdminAccountingExpenseDomain

import type { AdminAccountingExpenseDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';
import {
  AdminAccountingExpensesExpenseEntity,
  type AdminExpenseApprovalStatus,
  type AdminExpensePaymentMode,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-expense.entity.js';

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

  /** Maps a domain expense model back into a detached TypeORM entity shell (Rule 89 symmetry). */
  static toEntity(domain: AdminAccountingExpenseDomain): AdminAccountingExpensesExpenseEntity {
    const entity = new AdminAccountingExpensesExpenseEntity();
    entity.id = domain.id;
    entity.libraryId = domain.libraryId;
    entity.branchId = domain.branchId;
    entity.expenseDate = domain.expenseDate;
    entity.categoryId = domain.categoryId;
    entity.categoryName = domain.categoryName;
    entity.description = domain.description;
    entity.amountMinor = domain.amountMinor;
    entity.currency = domain.currency;
    entity.paidBy = domain.paidBy;
    entity.mode = domain.mode as AdminExpensePaymentMode;
    entity.vendorName = domain.vendorName;
    entity.voucherNo = domain.voucherNo;
    entity.receiptUrl = domain.receiptUrl;
    entity.isPettyCashRequest = domain.isPettyCashRequest;
    entity.requestedBy = domain.requestedBy;
    entity.status = domain.status as AdminExpenseApprovalStatus;
    entity.rejectionReason = domain.rejectionReason;
    entity.approvedBy = domain.approvedBy;
    entity.approvedAt = domain.approvedAt ? new Date(domain.approvedAt) : null;
    entity.notes = domain.notes;
    entity.createdAt = new Date(domain.createdAt);
    return entity;
  }
}
