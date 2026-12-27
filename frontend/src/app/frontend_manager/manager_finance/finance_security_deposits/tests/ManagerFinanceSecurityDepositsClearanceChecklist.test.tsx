import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ManagerFinanceSecurityDepositsRefundModal from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsRefundModal';
import ManagerFinanceSecurityDepositsTimeHorizonBar from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsTimeHorizonBar';

describe('Module 17: Security Deposits - Exit Clearance Checklist', () => {
  const sampleDeposit = {
    id: 1,
    studentName: 'Amit Sharma',
    smartId: 'LIB-001',
    depositAmount: 1000,
    status: 'held' as const,
    collectedBy: 'Manager',
    collectedDate: '2026-01-10',
    deductionAmount: 0,
    deductionReason: '',
    refundedDate: '',
  };

  it('renders clearance checklist and disables refund until all items are verified', () => {
    const handleConfirm = vi.fn();
    const handleClose = vi.fn();

    render(
      <ManagerFinanceSecurityDepositsRefundModal
        refundTarget={sampleDeposit}
        onClose={handleClose}
        refundMode="upi"
        onRefundModeChange={vi.fn()}
        refundRef="UPI-123456"
        onRefundRefChange={vi.fn()}
        onConfirmRefund={handleConfirm}
      />
    );

    // Verify modal title and student name
    expect(screen.getByText('Exit Clearance & Deposit Refund')).toBeInTheDocument();
    expect(screen.getByText(/Amit Sharma/)).toBeInTheDocument();

    // Verify all 5 checklist items exist
    expect(screen.getByTestId('checklist-locker-key')).toBeInTheDocument();
    expect(screen.getByTestId('checklist-id-card')).toBeInTheDocument();
    expect(screen.getByTestId('checklist-desk-inspected')).toBeInTheDocument();
    expect(screen.getByTestId('checklist-assets-returned')).toBeInTheDocument();
    expect(screen.getByTestId('checklist-dues-cleared')).toBeInTheDocument();

    // Verify confirm button is disabled initially
    const confirmBtn = screen.getByTestId('confirm-deposit-refund-btn');
    expect(confirmBtn).toBeDisabled();

    // Click "Verify All"
    const verifyAllBtn = screen.getByText('Verify All');
    fireEvent.click(verifyAllBtn);

    // Now confirm button should be enabled
    expect(confirmBtn).not.toBeDisabled();

    // Submit form
    fireEvent.click(confirmBtn);
    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it('validates damage deduction against remaining balance instead of gross deposit (MG-P4-U18-B05)', () => {
    const partialDeposit = {
      ...sampleDeposit,
      depositAmount: 1000,
      deductionAmount: 600,
      deductionReason: 'Locker key lost',
    };
    const handleConfirm = vi.fn();

    render(
      <ManagerFinanceSecurityDepositsRefundModal
        refundTarget={partialDeposit}
        onClose={vi.fn()}
        refundMode="upi"
        onRefundModeChange={vi.fn()}
        refundRef="UTR-1"
        onRefundRefChange={vi.fn()}
        onConfirmRefund={handleConfirm}
      />
    );

    fireEvent.click(screen.getByText('Verify All'));
    fireEvent.click(screen.getByLabelText('Property Damage Deduction?'));
    const dmgInput = screen.getByLabelText(/Deduction Amount/);
    expect(dmgInput).toHaveAttribute('max', '400');

    fireEvent.change(dmgInput, { target: { value: '800' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/400/);
    expect(screen.getByTestId('confirm-deposit-refund-btn')).toBeDisabled();

    fireEvent.change(dmgInput, { target: { value: '250' } });
    expect(screen.getByTestId('net-refund-payable-amount')).toHaveTextContent(/150/);
    expect(screen.getByTestId('confirm-deposit-refund-btn')).not.toBeDisabled();
  });

  it('shows accessible alert when customStartDate exceeds customEndDate (S18-B5)', () => {
    render(
      <ManagerFinanceSecurityDepositsTimeHorizonBar
        timeHorizon="custom"
        onChangeTimeHorizon={vi.fn()}
        customStartDate="2026-05-20"
        onCustomStartDateChange={vi.fn()}
        customEndDate="2026-05-10"
        onCustomEndDateChange={vi.fn()}
        activeCount={4}
        invalidRangeMessage="From date cannot be after To date."
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('From date cannot be after To date.');
    expect(screen.getByLabelText(/From:/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/To:/i)).toHaveAttribute('aria-invalid', 'true');
  });
});
