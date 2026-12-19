import ManagerAccountsExpensesExpenseSummaryCards from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesExpenseSummaryCards';
import { managerAccountsExpensesAddExpenseModalSchema } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/schemas/ManagerAccountsExpensesExpenseDraftSchema';
import { ManagerAccountsExpensesHarness } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/tests/harness/ManagerAccountsExpensesHarness';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('ManagerAccountsExpensesPettyCashVsBank', () => {
  it('validates schema with source field properly and defaults paidBy empty', () => {
    const pettyCashData = {
      category: 'Cleaning',
      description: 'Broom & cleaning liquid',
      amount: '150.00',
      mode: 'cash' as const,
      source: 'petty_cash' as const,
    };
    const parsed = managerAccountsExpensesAddExpenseModalSchema.safeParse(pettyCashData);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.paidBy).toBe('');
    }

    const bankData = {
      category: 'Electricity',
      description: 'Electricity bill April',
      amount: '5000.00',
      mode: 'bank' as const,
      source: 'bank_direct' as const,
      paidBy: 'Branch Lead',
    };
    expect(managerAccountsExpensesAddExpenseModalSchema.safeParse(bankData).success).toBe(true);
  });

  it('renders separate summary cards for Petty Cash Float and Bank / Owner Account', () => {
    const sampleExpenses: Expense[] = [
      { id: 1, date: '2026-04-01', category: 'Electricity', description: 'Electricity bill', amount: 500000, mode: 'bank', source: 'bank_direct', paidBy: 'Owner' },
      { id: 2, date: '2026-04-02', category: 'Cleaning', description: 'Broom & Tea', amount: 15000, mode: 'cash', source: 'petty_cash', paidBy: 'Counter' },
      { id: 3, date: '2026-04-03', category: 'Stationery', description: 'Registers', amount: 50000, mode: 'cash', source: 'petty_cash', paidBy: 'Staff' },
    ];

    const formatCurrency = (minor: number) => `₹${(minor / 100).toLocaleString('en-IN')}`;

    render(
      <ManagerAccountsExpensesHarness>
        <ManagerAccountsExpensesExpenseSummaryCards
          expenses={sampleExpenses}
          visibleExpenses={sampleExpenses}
          formatCurrency={formatCurrency}
          labels={{
            totalExpenses: 'Total Outflow',
            thisMonth: 'Filtered Spend',
            entries: 'Entries',
            categories: 'Categories',
            cumulativeRecordedOutflow: 'Cumulative recorded outflow',
            pettyCashFloat: 'Petty Cash Float',
            counterDrawerCash: (count) => `Counter drawer cash (${count} vouchers)`,
            bankOwnerAccount: 'Bank / Owner Account',
            directBankUpi: (count) => `Direct bank & UPI (${count} vouchers)`,
          }}
          timeHorizonLabel="This Month"
        />
      </ManagerAccountsExpensesHarness>,
    );

    expect(screen.getByText(/Petty Cash Float/i)).toBeInTheDocument();
    expect(screen.getByText('₹650')).toBeInTheDocument();
    expect(screen.getByText(/Bank \/ Owner Account/i)).toBeInTheDocument();
    expect(screen.getByText('₹5,000')).toBeInTheDocument();
  });
});
