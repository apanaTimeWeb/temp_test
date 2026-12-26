// RESPONSIBILITY: Local domain event constants for accounting-expenses (Rule 0A.2 item 7, Rule 50).
// FLOW: AdminAccountingExpensesWriteRepository -> public.outbox_events -> host event-registry.constants.ts

export const ADMIN_ACCOUNTING_EXPENSES_EVENTS = {
  CREATED: 'ACCOUNTING.EXPENSE.CREATED',
  APPROVED: 'ACCOUNTING.EXPENSE.APPROVED',
  REJECTED: 'ACCOUNTING.EXPENSE.REJECTED',
  DELETED: 'ACCOUNTING.EXPENSE.DELETED',
  CATEGORY_CREATED: 'ACCOUNTING.EXPENSE_CATEGORY.CREATED',
} as const;

export type AdminAccountingExpensesEventName =
  (typeof ADMIN_ACCOUNTING_EXPENSES_EVENTS)[keyof typeof ADMIN_ACCOUNTING_EXPENSES_EVENTS];
