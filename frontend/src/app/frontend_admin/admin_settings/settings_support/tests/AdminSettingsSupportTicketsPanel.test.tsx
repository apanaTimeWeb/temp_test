import AdminSupportTicketsPanel from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportTicketsPanel';
import {
  createAdminSupportTicket,
  fetchAdminSupportTicketDetail,
  fetchAdminSupportTickets,
  uploadAdminSupportAttachment,
} from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import { toast } from '@/lib/toast';
import adminShellEn from '@/app/frontend_admin/admin_navigation/navigation_shell/locales/admin_shell_en.json';
import supportEn from '@/app/frontend_admin/admin_settings/settings_support/locales/admin_settings_support_en.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

const messages = {
  ...adminShellEn,
  ...supportEn,
};

const routerReplaceMock = vi.fn();
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: routerReplaceMock }),
  usePathname: () => '/admin/admin_settings/settings_support',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/app/frontend_admin/lib/adminBranchContext', () => ({
  useAdminBranch: () => ({
    selectedBranchId: '22222222-2222-4222-8222-222222222222',
    selectedBranch: { id: '22222222-2222-4222-8222-222222222222', name: 'Main Branch' },
    branches: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Main Branch' }],
  }),
}));

vi.mock('@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api', () => ({
  fetchAdminSupportTickets: vi.fn(async () => ({
    success: true,
    message: 'OK',
    requestId: 'req-list',
    data: [
      {
        id: '33333333-3333-4333-8333-333333333333',
        libraryId: '11111111-1111-4111-8111-111111111111',
        branchId: '22222222-2222-4222-8222-222222222222',
        ticketCode: 'SUP-40120',
        category: 'bug',
        subject: 'Turnstile latency spike',
        description: 'Gate scanner stalls for 4 seconds at entry.',
        priority: 'MEDIUM',
        status: 'OPEN',
        repliesCount: 1,
        superadminTicketId: null,
        createdAt: '2026-12-12T10:00:00.000Z',
      },
      {
        id: '44444444-4444-4444-8444-444444444444',
        libraryId: '11111111-1111-4111-8111-111111111111',
        branchId: '22222222-2222-4222-8222-222222222222',
        ticketCode: 'SUP-40121',
        category: 'billing',
        subject: 'GST receipt PDF error',
        description: 'Invoice PDF omits GSTIN line item.',
        priority: 'URGENT',
        status: 'RESOLVED',
        repliesCount: 3,
        superadminTicketId: '55555555-5555-4555-8555-555555555555',
        createdAt: '2026-12-11T09:00:00.000Z',
      },
    ],
  })),
  fetchAdminSupportTicketDetail: vi.fn(async (id: string) => ({
    success: true,
    message: 'OK',
    requestId: 'req-detail',
    data: {
      id,
      libraryId: '11111111-1111-4111-8111-111111111111',
      branchId: '22222222-2222-4222-8222-222222222222',
      ticketCode: 'SUP-40120',
      category: 'bug',
      subject: 'Turnstile latency spike',
      description: 'Detailed diagnostic log for turnstile latency.',
      priority: 'MEDIUM',
      status: 'OPEN',
      repliesCount: 1,
      superadminTicketId: null,
      createdAt: '2026-12-12T10:00:00.000Z',
    },
  })),
  createAdminSupportTicket: vi.fn(async (body: Record<string, unknown>) => ({
    success: true,
    message: 'CREATED',
    requestId: 'req-create',
    data: {
      id: '66666666-6666-4666-8666-666666666666',
      libraryId: '11111111-1111-4111-8111-111111111111',
      branchId: String(body.branchId ?? ''),
      ticketCode: 'SUP-88912',
      category: String(body.category ?? 'other'),
      subject: String(body.subject ?? ''),
      description: String(body.description ?? ''),
      priority: String(body.priority ?? 'MEDIUM'),
      status: 'OPEN',
      repliesCount: 0,
      superadminTicketId: null,
      createdAt: '2026-12-15T12:00:00.000Z',
    },
  })),
  uploadAdminSupportAttachment: vi.fn(async () => {
    throw new Error('Payload too large');
  }),
}));

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <AdminSupportTicketsPanel />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminSupportTicketsPanel', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders live tickets with distinct priority labels and loads ticket detail dialog', async () => {
    renderPanel();

    await waitFor(() => {
      expect(screen.getByText('#SUP-40120')).toBeTruthy();
      expect(screen.getByText('#SUP-40121')).toBeTruthy();
    });

    expect(vi.mocked(fetchAdminSupportTickets)).toHaveBeenCalledWith(
      '22222222-2222-4222-8222-222222222222',
      1,
      100,
    );
    expect(screen.getByText(/Priority:\s*Medium/i)).toBeTruthy();
    expect(screen.getByText(/Priority:\s*Critical/i)).toBeTruthy();

    const detailButtons = screen.getAllByRole('button', { name: 'View details' });
    fireEvent.click(detailButtons[0]);

    await waitFor(() => {
      expect(vi.mocked(fetchAdminSupportTicketDetail)).toHaveBeenCalledWith('33333333-3333-4333-8333-333333333333');
      expect(screen.getByText('Detailed diagnostic log for turnstile latency.')).toBeTruthy();
    });
  });

  it('creates a new ticket with persisted reference confirmation', async () => {
    renderPanel();

    await waitFor(() => expect(screen.getByText('#SUP-40120')).toBeTruthy());

    fireEvent.click(screen.getByTestId('admin_support-AdminSettingsSupportMain-control-002'));

    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'feature' } });
    fireEvent.change(screen.getByLabelText('Priority'), { target: { value: 'high' } });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Bulk locker QR export' } });
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Need PDF export of locker QR codes per branch.' },
    });

    fireEvent.click(screen.getByTestId('admin_support-AdminSettingsSupportMain-control-009'));

    await waitFor(() => {
      expect(vi.mocked(createAdminSupportTicket)).toHaveBeenCalledWith(
        {
          branchId: '22222222-2222-4222-8222-222222222222',
          category: 'feature',
          priority: 'HIGH',
          subject: 'Bulk locker QR export',
          description: 'Need PDF export of locker QR codes per branch.',
        },
        expect.any(String),
      );
      expect(screen.getByText(/Ticket Reference:\s*SUP-88912/i)).toBeTruthy();
    });
  });

  it('debounces search input by 300ms before updating URL query param', async () => {
    vi.useFakeTimers();
    try {
      renderPanel();
      const input = screen.getByTestId('admin_support-ticket-search-input');
      fireEvent.change(input, { target: { value: 't' } });
      fireEvent.change(input, { target: { value: 'tu' } });
      fireEvent.change(input, { target: { value: 'turnstile' } });
      expect(routerReplaceMock).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(299);
      expect(routerReplaceMock).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(routerReplaceMock).toHaveBeenCalledTimes(1);
      expect(routerReplaceMock.mock.calls[0]?.[0]).toContain('q=turnstile');
    } finally {
      vi.useRealTimers();
    }
  });

  it('surfaces attachment upload errors instead of swallowing them on ticket creation', async () => {
    vi.mocked(uploadAdminSupportAttachment).mockRejectedValueOnce(new Error('Request timed out'));
    const toastErrorSpy = vi.spyOn(toast, 'error');
    renderPanel();

    await waitFor(() => expect(screen.getByText('#SUP-40120')).toBeTruthy());
    fireEvent.click(screen.getByTestId('admin_support-AdminSettingsSupportMain-control-002'));

    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'bug' } });
    fireEvent.change(screen.getByLabelText('Priority'), { target: { value: 'medium' } });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Receipt upload issue' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Attachment upload failed during ticket submission.' } });

    const fileInput = screen.getByLabelText(/attachment/i);
    const pngFile = new File(['png-bytes'], 'proof.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [pngFile] } });

    fireEvent.click(screen.getByTestId('admin_support-AdminSettingsSupportMain-control-009'));

    await waitFor(() => {
      expect(vi.mocked(uploadAdminSupportAttachment)).toHaveBeenCalledWith(
        '66666666-6666-4666-8666-666666666666',
        pngFile,
      );
      expect(screen.getByTestId('admin_support-attachment-upload-error')).toBeTruthy();
      expect(toastErrorSpy).toHaveBeenCalled();
    });
  });
});
