import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';

export const MANAGER_ACCOUNTS_EXPENSES_SCENARIOS = {
  empty: [] as Expense[],
  populated: [
    {
      id: 1,
      date: '2026-04-12',
      category: 'Utilities',
      description: 'Electricity Bill',
      amount: 3200,
      paidBy: 'Manager',
      mode: 'upi',
      source: 'bank_direct',
    },
  ] satisfies Expense[],
  backendRows: [
    {
      id: '401',
      expenseDate: '2026-04-12T00:00:00.000Z',
      categoryName: 'Maintenance',
      description: 'AC Filter Service',
      amountMinor: 1500,
      paidBy: 'Branch Manager',
      mode: 'CASH',
      source: 'petty_cash',
    },
  ],
} as const;
