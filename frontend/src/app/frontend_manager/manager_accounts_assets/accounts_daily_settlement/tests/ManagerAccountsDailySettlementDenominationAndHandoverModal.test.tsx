import '@testing-library/jest-dom/vitest';
import { ManagerAccountsDailySettlementDenominationAndHandoverModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementDenominationAndHandoverModal';
import { ManagerAccountsDailySettlementHarness } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/tests/harness/ManagerAccountsDailySettlementHarness';
import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ManagerAccountsDailySettlementDenominationAndHandoverModal', () => {
  const mockEntry: Entry = {
    id: '11111111-1111-4111-8111-111111111101',
    shift: 'Morning Shift (6 AM - 2 PM)',
    openingBalance: 100000,
    cashCollected: 750000,
    upiCollected: 1200000,
    expenses: 50000,
    closingBalance: 800000, // ₹8,000 expected
    status: 'pending',
    settledBy: '',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    if (typeof navigator !== 'undefined') {
      Object.assign(navigator, {
        clipboard: {
          writeText: vi.fn().mockResolvedValue(undefined),
        },
      });
    }
  });

  it('renders denomination counter rows and keeps recipient/manager create defaults empty', () => {
    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementDenominationAndHandoverModal
          isOpen={true}
          onClose={vi.fn()}
          entry={mockEntry}
        />
      </ManagerAccountsDailySettlementHarness>,
    );

    expect(screen.getByText(/Currency Denomination Counter & Owner Handover/i)).toBeInTheDocument();
    expect(screen.getByText('₹500 Note')).toBeInTheDocument();
    expect(screen.getByText('₹200 Note')).toBeInTheDocument();
    expect(screen.getByText('₹100 Note')).toBeInTheDocument();
    expect(screen.getAllByText('₹8,000').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText(/Handover Received By/i)).toHaveValue('');
    expect(screen.getByLabelText(/Handed Over By/i)).toHaveValue('');
  });

  it('blocks invalid submission with inline errors and focuses first invalid field', async () => {
    const onConfirm = vi.fn();
    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementDenominationAndHandoverModal
          isOpen={true}
          onClose={vi.fn()}
          entry={mockEntry}
          onConfirmSettlement={onConfirm}
        />
      </ManagerAccountsDailySettlementHarness>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Confirm & Sign-Off Handover/i }));

    await waitFor(() => {
      expect(screen.getByText('Recipient name is required.')).toBeInTheDocument();
      expect(screen.getByText('Manager name is required.')).toBeInTheDocument();
    });
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('keeps modal open when async settlement fails and closes when it succeeds', async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementDenominationAndHandoverModal
          isOpen={true}
          onClose={onClose}
          entry={mockEntry}
          branchLabel="Main Branch"
          onConfirmSettlement={onConfirm}
        />
      </ManagerAccountsDailySettlementHarness>,
    );

    fireEvent.change(screen.getByLabelText(/Handover Received By/i), { target: { value: 'Owner A' } });
    fireEvent.change(screen.getByLabelText(/Handed Over By/i), { target: { value: 'Manager B' } });

    fireEvent.click(screen.getByRole('button', { name: /Confirm & Sign-Off Handover/i }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Handover Received By/i)).toHaveValue('Owner A');

    fireEvent.click(screen.getByRole('button', { name: /Confirm & Sign-Off Handover/i }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('switches to Owner Handover Receipt tab without hardcoded demo branch/phone', () => {
    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementDenominationAndHandoverModal
          isOpen={true}
          onClose={vi.fn()}
          entry={mockEntry}
          branchLabel="Verified Branch"
        />
      </ManagerAccountsDailySettlementHarness>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Owner Handover Receipt/i }));
    expect(screen.getByText(/Daily Cash Handover Receipt/i)).toBeInTheDocument();
    expect(screen.getByText(/Verified Branch/i)).toBeInTheDocument();
    expect(screen.queryByText(/98765 43210/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Handed Over By \(Branch Manager\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Received & Confirmed By \(Owner\)/i)).toBeInTheDocument();
  });

  it('copies WhatsApp handover summary when WhatsApp button is clicked', async () => {
    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementDenominationAndHandoverModal
          isOpen={true}
          onClose={vi.fn()}
          entry={mockEntry}
        />
      </ManagerAccountsDailySettlementHarness>,
    );

    fireEvent.click(screen.getByRole('button', { name: /WhatsApp Summary/i }));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalled());
  });
});
