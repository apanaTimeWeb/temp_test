import { AdminMembersDirectoryDetailOperationsTabs } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryDetailOperationsTabs';
import { AdminMembersDirectoryMemberDetailCard } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryMemberDetailCard';
import type { AdminMemberLedgerResponse } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_ledger.api';
import adminMembersMessages from '@/app/frontend_admin/admin_members/members_directory/locales/admin_members_directory_en.json';
import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { formatHistoricalPaymentPeriod } from '@/app/frontend_admin/admin_members/members_directory/utils/adminMembersDirectoryDetailData';
import { apiFetch } from '@/lib/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

const CURRENT_MEMBER: AdminMembersMember = {
  id: '33333333-3333-4333-8333-333333333333',
  branchId: '22222222-2222-4222-8222-222222222222',
  name: 'Riya Sharma',
  email: 'riya@example.test',
  phone: '9876543210',
  plan: 'Current Platinum Plan',
  shift: 'Current Night Shift',
  status: 'Active',
  expiryDate: '2029-09-09',
  currencyCode: 'INR',
};

const LEDGER_FIXTURE: AdminMemberLedgerResponse = {
  memberId: CURRENT_MEMBER.id,
  totalPaidMinor: '250000',
  dueFeeMinor: '0',
  currency: 'INR',
  waivers: [],
  incidents: [],
  activities: [],
  payments: [
    {
      id: 'pay-with-snapshot',
      receiptNumber: 'RCP-SNAP-001',
      date: '2025-01-05',
      amountMinor: '150000',
      lateFeeMinor: '0',
      currency: 'INR',
      mode: 'UPI',
      ref: 'UTR-001',
      status: 'PAID',
      remark: null,
      planName: 'Legacy Annual Plan',
      shiftName: 'Morning Shift',
      periodStart: '2025-01-01',
      periodEnd: '2025-12-31',
    },
    {
      id: 'pay-null-snapshot',
      receiptNumber: 'RCP-NULL-002',
      date: '2024-06-10',
      amountMinor: '100000',
      lateFeeMinor: '0',
      currency: 'INR',
      mode: 'CASH',
      ref: null,
      status: 'PAID',
      remark: null,
      planName: null,
      shiftName: null,
      periodStart: null,
      periodEnd: null,
    },
    {
      id: 'pay-omitted-snapshot',
      receiptNumber: 'RCP-OLD-003',
      date: '2024-01-02',
      amountMinor: '50000',
      lateFeeMinor: '0',
      currency: 'INR',
      mode: 'CARD',
      ref: null,
      status: 'PAID',
      remark: null,
    },
  ],
};

describe('AD-U17-B16 historical payment snapshot display', () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockReset();
  });

  it('formats historical period ranges cleanly and falls back to em-dash when empty', () => {
    expect(formatHistoricalPaymentPeriod('2025-01-01', '2025-12-31')).toBe('2025-01-01 – 2025-12-31');
    expect(formatHistoricalPaymentPeriod('2025-01-01', null)).toBe('2025-01-01 – —');
    expect(formatHistoricalPaymentPeriod(null, '2025-12-31')).toBe('— – 2025-12-31');
    expect(formatHistoricalPaymentPeriod(null, null)).toBe('—');
    expect(formatHistoricalPaymentPeriod('  ', undefined)).toBe('—');
  });

  it('renders historical snapshot in paymentHistory tab and never substitutes current plan or expiry when null or omitted', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-ledger-snap',
      data: LEDGER_FIXTURE,
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={adminMembersMessages}>
          <AdminMembersDirectoryMemberDetailCard member={CURRENT_MEMBER} detailTab="paymentHistory" />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('RCP-SNAP-001')).toBeTruthy();
    });

    const snapRow = screen.getByText('RCP-SNAP-001').closest('tr');
    expect(snapRow).not.toBeNull();
    expect(within(snapRow!).getByText('Legacy Annual Plan')).toBeTruthy();
    expect(within(snapRow!).getByText('Morning Shift')).toBeTruthy();
    expect(within(snapRow!).getByText(/2025-01-01 – 2025-12-31/)).toBeTruthy();
    expect(within(snapRow!).queryByText(/Current Platinum Plan/i)).toBeNull();

    const nullRow = screen.getByText('RCP-NULL-002').closest('tr');
    expect(nullRow).not.toBeNull();
    expect(within(nullRow!).getByText('Subscription Payment')).toBeTruthy();
    expect(within(nullRow!).queryByText(/Current Platinum Plan/i)).toBeNull();
    expect(within(nullRow!).queryByText(/Current Night Shift/i)).toBeNull();
    expect(within(nullRow!).queryByText(/2029-09-09/)).toBeNull();
    expect(within(nullRow!).getByText('—')).toBeTruthy();

    const omittedRow = screen.getByText('RCP-OLD-003').closest('tr');
    expect(omittedRow).not.toBeNull();
    expect(within(omittedRow!).getByText('Subscription Payment')).toBeTruthy();
    expect(within(omittedRow!).queryByText(/Current Platinum Plan/i)).toBeNull();
    expect(within(omittedRow!).getByText('—')).toBeTruthy();
  });

  it('renders historical snapshot in renewalHistory tab and shows em-dash when null', () => {
    render(
      <NextIntlClientProvider locale="en" messages={adminMembersMessages}>
        <AdminMembersDirectoryDetailOperationsTabs
          detailTab="renewalHistory"
          member={CURRENT_MEMBER}
          expiryDate="2029-09-09"
          ledger={LEDGER_FIXTURE}
          activityFilter="all"
          onChangeActivityFilter={vi.fn()}
          onPreviewReceipt={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    const snapRow = screen.getByText('RCP-SNAP-001').closest('tr');
    expect(snapRow).not.toBeNull();
    expect(within(snapRow!).getByText('Legacy Annual Plan')).toBeTruthy();
    expect(within(snapRow!).getByText('Morning Shift')).toBeTruthy();
    expect(within(snapRow!).getByText('2025-01-01 – 2025-12-31')).toBeTruthy();

    const nullRow = screen.getByText('RCP-NULL-002').closest('tr');
    expect(nullRow).not.toBeNull();
    expect(within(nullRow!).queryByText(/Current Platinum Plan/i)).toBeNull();
    expect(within(nullRow!).queryByText(/2029-09-09/)).toBeNull();
    expect(within(nullRow!).getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });
});
