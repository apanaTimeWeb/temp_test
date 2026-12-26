// RESPONSIBILITY: Canonical Rule 50 outbox envelope and complete audit snapshot builders for operating expenses.
// FLOW: AdminAccountingExpensesService -> audit.helper.ts -> WriteRepository

import { ADMIN_ACCOUNTING_EXPENSES_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';

import type { AdminAccountingExpenseDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

/** Builds the mutable/financial state snapshot of an expense for audit oldValue/newValue diffs. */
export function buildExpenseAuditSnapshot(expense: AdminAccountingExpenseDomain): Record<string, unknown> {
  return {
    branchId: expense.branchId,
    categoryId: expense.categoryId,
    categoryName: expense.categoryName,
    voucherNo: expense.voucherNo,
    amountMinor: expense.amountMinor,
    currency: expense.currency,
    mode: expense.mode,
    status: expense.status,
    rejectionReason: expense.rejectionReason,
    approvedBy: expense.approvedBy,
    approvedAt: expense.approvedAt,
  };
}

/** Builds a canonical Rule 50 outbox event payload for expense mutations. */
export function buildExpenseOutboxPayload(input: {
  readonly eventType: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly expenseId: string;
  readonly actorId: string | null;
  readonly requestId: string;
  readonly status?: string;
  readonly amountMinor?: string;
  readonly currency?: string;
  readonly voucherNo?: string | null;
}): Record<string, unknown> {
  return {
    eventName: input.eventType,
    eventVersion: ADMIN_ACCOUNTING_EXPENSES_OUTBOX_SCHEMA_VERSION,
    tenantScope: { libraryId: input.libraryId, branchId: input.branchId },
    aggregateId: input.expenseId,
    occurredAt: new Date().toISOString(),
    correlationId: input.requestId,
    actorId: input.actorId,
    libraryId: input.libraryId,
    branchId: input.branchId,
    expenseId: input.expenseId,
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.amountMinor !== undefined ? { amountMinor: input.amountMinor } : {}),
    ...(input.currency !== undefined ? { currency: input.currency } : {}),
    ...(input.voucherNo !== undefined ? { voucherNo: input.voucherNo } : {}),
  };
}
