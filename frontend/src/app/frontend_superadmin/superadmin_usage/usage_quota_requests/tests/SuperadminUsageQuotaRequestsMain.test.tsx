import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/locales/superadmin_usage_quota_requests_en.json';
import { SuperadminUsageQuotaRequestsMain } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsMain';
import {
  MOCK_QUOTA_REQUESTS_LIST,
  MOCK_QUOTA_REQUESTS_KPIS,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/mocks/fixtures/superadmin_usage_quota_requests.fixtures';

vi.mock('@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/hooks/useSuperadminUsageQuotaRequestsQueries', () => ({
  useSuperadminUsageQuotaRequestsQueries: () => ({
    requests: MOCK_QUOTA_REQUESTS_LIST,
    total: MOCK_QUOTA_REQUESTS_LIST.length,
    kpis: MOCK_QUOTA_REQUESTS_KPIS,
    isPending: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('SuperadminUsageQuotaRequestsMain Component', () => {
  it('renders header banner with SuperAdmin Approval Gate badge', () => {
    renderWithClient(<SuperadminUsageQuotaRequestsMain />);
    expect(screen.getByText(/Branch & Quota Upgrade Requests/i)).toBeInTheDocument();
    expect(screen.getByText(/SuperAdmin Approval Gate/i)).toBeInTheDocument();
    expect(screen.getByText(/Zero Silent Extra Billing Enforced/i)).toBeInTheDocument();
  });

  it('renders KPI summary cards with counts', () => {
    renderWithClient(<SuperadminUsageQuotaRequestsMain />);
    expect(screen.getAllByText('Pending Review').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Branch Expansions').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Approved Quotas')).toBeInTheDocument();
  });

  it('renders table rows showing 4th branch expansion requests and action buttons', () => {
    renderWithClient(<SuperadminUsageQuotaRequestsMain />);
    expect(screen.getByText(/Nalanda Digital Study Center/i)).toBeInTheDocument();
    expect(screen.getByText(/Patna Central Reading Rooms/i)).toBeInTheDocument();
    
    // Check 1-click Approve buttons
    const approveButtons = screen.getAllByRole('button', { name: /Approve/i });
    expect(approveButtons.length).toBeGreaterThan(0);

    // Click Approve button to open approval modal
    fireEvent.click(approveButtons[0]);
    expect(screen.getByText(/Approve Resource Quota Expansion/i)).toBeInTheDocument();
    expect(screen.getByText(/Approved Capacity Limit/i)).toBeInTheDocument();
  });
});
