import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SuperadminBillingOutstandingRevenueReports from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/components/SuperadminBillingOutstandingRevenueReports';
import { SAMPLE_OVERDUE_RECORDS } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/mocks/SuperadminBillingRevenueReportsFixtures';

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.api', () => ({
  fetchBillingOutstandingReports: vi.fn(async () => ({
    success: true,
    data: { items: SAMPLE_OVERDUE_RECORDS },
  })),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

describe('SuperadminBillingOutstandingRevenueReports', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads overdue tenant accounts from live API response and applies late fee', async () => {
    render(<SuperadminBillingOutstandingRevenueReports />);
    expect(await screen.findByText('Pinnacle Study Spaces')).toBeInTheDocument();
    expect(screen.getByText('INV-2026-0004')).toBeInTheDocument();

    const feeButtons = screen.getAllByRole('button', { name: /\+₹500 Fee/i });
    fireEvent.click(feeButtons[0]);
    expect(screen.getByText('₹3,450')).toBeInTheDocument();
  });
});
