import { ManagerAccountsExpensesAddExpenseModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_dialogs/ManagerAccountsExpensesAddExpenseModal';
import { ManagerAccountsExpensesDeleteConfirmModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_dialogs/ManagerAccountsExpensesDeleteConfirmModal';
import { ManagerAccountsExpensesHarness } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/tests/harness/ManagerAccountsExpensesHarness';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const SAMPLE_EXPENSE: Expense = {
  id: 1,
  backendId: '550e8400-e29b-41d4-a716-446655440999',
  date: '2026-04-12',
  category: 'Electricity',
  description: 'Meter Recharge',
  amount: 250000,
  paidBy: 'Branch Lead',
  mode: 'upi',
  source: 'bank_direct',
};

describe('ManagerAccountsExpenses Add & Delete Confirm Modals', () => {
  it('starts with empty paidBy, sends voucherNo separately, and keeps modal open on failure', async () => {
    const onClose = vi.fn();
    const onAddExpense = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    render(
      <ManagerAccountsExpensesHarness>
        <ManagerAccountsExpensesAddExpenseModal isOpen categories={['Electricity', 'Internet']} onClose={onClose} onAddExpense={onAddExpense} />
      </ManagerAccountsExpensesHarness>,
    );

    const paidByInput = screen.getByLabelText(/Disbursed By/i) as HTMLInputElement;
    expect(paidByInput.value).toBe('');

    // Submit empty -> focuses first invalid field (description)
    fireEvent.click(screen.getByRole('button', { name: /Record Expense/i }));
    await waitFor(() => {
      expect(screen.getByText(/Expense description is required/i)).toBeInTheDocument();
    });
    expect(onAddExpense).not.toHaveBeenCalled();

    // Fill valid fields
    fireEvent.change(screen.getByLabelText(/Description \/ Purpose/i), { target: { value: 'Broadband Renewal' } });
    fireEvent.change(screen.getByLabelText(/Amount \(INR\)/i), { target: { value: '1499.50' } });
    fireEvent.change(screen.getByLabelText(/Bill \/ Voucher #/i), { target: { value: 'INV-42' } });
    fireEvent.click(screen.getByRole('button', { name: /Record Expense/i }));

    await waitFor(() => {
      expect(onAddExpense).toHaveBeenCalledTimes(1);
    });
    const firstPayload = onAddExpense.mock.calls[0][0] as Expense;
    expect(firstPayload.description).toBe('Broadband Renewal');
    expect(firstPayload.voucherNo).toBe('INV-42');
    expect(firstPayload.amount).toBe(149950);
    expect(onClose).not.toHaveBeenCalled();

    // Retry succeeds -> closes
    fireEvent.click(screen.getByRole('button', { name: /Record Expense/i }));
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('requires confirmation before deleting and shows discard guard on dirty add form', async () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const { rerender } = render(
      <ManagerAccountsExpensesHarness>
        <ManagerAccountsExpensesDeleteConfirmModal
          expense={SAMPLE_EXPENSE}
          isDeleting={false}
          formatCurrency={(v) => `₹${v / 100}`}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      </ManagerAccountsExpensesHarness>,
    );

    expect(screen.getByText(/Confirm Expense Deletion/i)).toBeInTheDocument();
    expect(screen.getByText('Meter Recharge')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Delete Voucher/i }));
    expect(onConfirm).toHaveBeenCalledWith(SAMPLE_EXPENSE);

    rerender(
      <ManagerAccountsExpensesHarness>
        <ManagerAccountsExpensesDeleteConfirmModal
          expense={SAMPLE_EXPENSE}
          isDeleting
          formatCurrency={(v) => `₹${v / 100}`}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      </ManagerAccountsExpensesHarness>,
    );
    expect(screen.getByRole('button', { name: /Deleting/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Cancel/i })).toBeDisabled();
  });

  it('prompts discard confirmation when closing a dirty add-expense modal', async () => {
    const onClose = vi.fn();
    render(
      <ManagerAccountsExpensesHarness>
        <ManagerAccountsExpensesAddExpenseModal isOpen categories={['Electricity', 'Internet']} onClose={onClose} onAddExpense={vi.fn()} />
      </ManagerAccountsExpensesHarness>,
    );
    fireEvent.change(screen.getByLabelText(/Description \/ Purpose/i), { target: { value: 'Tea & Cups' } });
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(await screen.findByText(/unsaved changes/i)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Discard/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('disables category select and shows empty-state hint when Admin has not configured categories', () => {
    render(
      <ManagerAccountsExpensesHarness>
        <ManagerAccountsExpensesAddExpenseModal isOpen categories={[]} onClose={vi.fn()} onAddExpense={vi.fn()} />
      </ManagerAccountsExpensesHarness>,
    );
    expect(screen.getByLabelText(/Expense Category/i)).toBeDisabled();
    expect(screen.getByText(/No active expense categories are configured yet/i)).toBeInTheDocument();
  });
});
