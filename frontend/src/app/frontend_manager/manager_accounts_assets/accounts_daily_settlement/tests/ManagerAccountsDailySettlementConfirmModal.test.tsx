import '@testing-library/jest-dom/vitest';
import { ManagerAccountsDailySettlementConfirmModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementConfirmModal';
import { ManagerAccountsDailySettlementHarness } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/tests/harness/ManagerAccountsDailySettlementHarness';
import hiMessages from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/locales/manager_accounts_daily_settlement_domain_hi.json';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

describe('ManagerAccountsDailySettlementConfirmModal', () => {
  it('renders nothing when closed', () => {
    const { container } = render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementConfirmModal
          isOpen={false}
          shiftName={null}
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />
      </ManagerAccountsDailySettlementHarness>,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders dialog details when open with shiftName', () => {
    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementConfirmModal
          isOpen={true}
          shiftName="Morning (6AM–2PM)"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />
      </ManagerAccountsDailySettlementHarness>,
    );

    expect(screen.getByRole('alertdialog')).toBeDefined();
    expect(screen.getByText('Confirm Shift Settlement')).toBeDefined();
    expect(screen.getAllByText(/Morning \(6AM–2PM\)/i).length).toBeGreaterThan(0);
  });

  it('triggers onConfirm when Confirm Settlement button is clicked and disables while submitting', () => {
    const handleConfirm = vi.fn();
    const { rerender } = render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementConfirmModal
          isOpen={true}
          shiftName="Afternoon (2PM–9PM)"
          onConfirm={handleConfirm}
          onCancel={vi.fn()}
        />
      </ManagerAccountsDailySettlementHarness>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Settlement' }));
    expect(handleConfirm).toHaveBeenCalledTimes(1);

    rerender(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementConfirmModal
          isOpen={true}
          shiftName="Afternoon (2PM–9PM)"
          isSubmitting={true}
          onConfirm={handleConfirm}
          onCancel={vi.fn()}
        />
      </ManagerAccountsDailySettlementHarness>,
    );
    expect(screen.getByRole('button', { name: 'Confirm Settlement' })).toBeDisabled();
  });

  it('triggers onCancel when Cancel button or Escape key is pressed', () => {
    const handleCancel = vi.fn();
    render(
      <ManagerAccountsDailySettlementHarness>
        <ManagerAccountsDailySettlementConfirmModal
          isOpen={true}
          shiftName="Afternoon (2PM–9PM)"
          onConfirm={vi.fn()}
          onCancel={handleCancel}
        />
      </ManagerAccountsDailySettlementHarness>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(handleCancel).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleCancel).toHaveBeenCalledTimes(2);
  });

  it('renders localized Hindi copy when locale is hi', () => {
    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <ManagerAccountsDailySettlementConfirmModal
          isOpen={true}
          shiftName="Morning"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText('शिफ्ट निपटान की पुष्टि करें')).toBeInTheDocument();
  });
});
