import '@testing-library/jest-dom/vitest';
import { ManagerAccountsDailySettlementDetailsModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementDetailsModal';
import { ManagerAccountsDailySettlementHarness } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/tests/harness/ManagerAccountsDailySettlementHarness';
import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

describe('ManagerAccountsDailySettlementDetailsModal', () => {
  const varianceEntry: Entry = {
    id: 'uuid-night-1',
    shift: 'Night',
    openingBalance: 100000,
    cashCollected: 300000,
    upiCollected: 200000,
    expenses: 50000,
    closingBalance: 350000,
    actualHandoverCashMinor: 330000,
    differenceMinor: -20000,
    currency: 'INR',
    bankReferenceNumber: 'UTR-9988',
    managerNotes: 'Short by Rs 200',
    settledBy: 'Manager X',
    status: 'variance',
    rawStatus: 'DISCREPANCY_FLAGGED',
  };

  it('displays exact cash drawer formula, variance fields, and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementDetailsModal
          isOpen={true}
          entry={varianceEntry}
          dateScopeLabel="Today"
          formatCurrency={(val) => `₹${(val / 100).toFixed(0)}`}
          onClose={onClose}
        />
      </ManagerAccountsDailySettlementHarness>,
    );

    expect(screen.getByText(/Opening \+ Cash Collected - Expenses/i)).toBeInTheDocument();
    expect(screen.getByText('UTR-9988')).toBeInTheDocument();
    expect(screen.getByText('Short by Rs 200')).toBeInTheDocument();
    expect(screen.getByText('₹-200')).toBeInTheDocument();
    expect(screen.getAllByText(/Discrepancy Flagged/i).length).toBeGreaterThan(0);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
