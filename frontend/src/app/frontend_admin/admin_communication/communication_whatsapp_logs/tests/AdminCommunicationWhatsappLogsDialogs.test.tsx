import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminCommunicationWhatsappLogsMobileCards from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsMobileCards';
import AdminCommunicationWhatsappLogsPage from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsPage';
import { buildAdminCommunicationWhatsappLogColumns } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsTableColumns';
import AdminCommunicationWhatsappLogsViewModal from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsViewModal';
import waEn from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/locales/admin_communication_whatsapp_logs_en.json';
import adminNavigationEn from '@/lib/locales/admin_merged_en.json';
import adminNavigationHi from '@/lib/locales/admin_merged_hi.json';

const toastErrorSpy = vi.fn();
vi.mock('@/lib/toast', () => ({
  toast: {
    error: (...args: unknown[]) => toastErrorSpy(...args),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

const mockUseData = vi.fn();
vi.mock('@/app/frontend_admin/admin_communication/communication_whatsapp_logs/hooks/useAdminCommunicationWhatsappLogsData', () => ({
  useAdminCommunicationWhatsappLogsData: (...args: unknown[]) => mockUseData(...args),
}));

vi.mock('@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState', () => ({
  useAdminApplicationInfrastructureUrlQueryState: (_key: string, initial: string) => [initial, vi.fn()],
}));

describe('route loading/error boundary localization contract', () => {
  beforeEach(() => {
    toastErrorSpy.mockReset();
    mockUseData.mockReset();
  });

  it('uses only keys present in the shared English and Hindi ADMIN_NAVIGATION catalogs', () => {
    for (const messages of [adminNavigationEn.ADMIN_NAVIGATION, adminNavigationHi.ADMIN_NAVIGATION]) {
      expect(messages).toHaveProperty('ROUTE_ERROR_TITLE');
      expect(messages).toHaveProperty('ROUTE_ERROR_DESCRIPTION');
      expect(messages).toHaveProperty('ROUTE_ERROR_RETRY');
      expect(messages).toHaveProperty('LOADING_PAGE');
    }
  });

  it('reports copy rejection error toast and exposes modal testids in ViewModal', async () => {
    const rejectingCopy = vi.fn().mockRejectedValue(new Error('Clipboard denied'));
    render(
      <NextIntlClientProvider locale="en" messages={waEn}>
        <AdminCommunicationWhatsappLogsViewModal
          viewLog={{
            id: 'log-12345678',
            student: 'Riya Sharma',
            phone: '9876543210',
            message: 'Fee reminder',
            type: 'fee_reminder',
            status: 'Failed',
            dateTime: '2026-12-20 10:00 AM',
            error: 'Gateway error',
            dispatchMode: 'auto_api_single',
          }}
          onClose={vi.fn()}
          onCopy={rejectingCopy}
          onRetry={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByTestId('admin_communication-whatsapp-view-modal')).toBeInTheDocument();
    const copyBtn = screen.getByTestId('admin_communication-modal-copy-log-12345678');
    fireEvent.click(copyBtn);

    expect(rejectingCopy).toHaveBeenCalledWith('Fee reminder');
    await waitFor(() => {
      expect(toastErrorSpy).toHaveBeenCalledWith(
        waEn.ADMIN_COMMUNICATION.WHATSAPP_COPY_FAILED,
        { id: 'admin_communication-whatsapp-copy-failed' },
      );
    });
  });

  it('renders a single loading skeleton without empty state simultaneously and surfaces clipboard failure toast', async () => {
    mockUseData.mockReturnValue({
      logs: [],
      isLoading: true,
      isError: false,
      isRetrying: false,
      errorMessage: '',
      refetch: vi.fn(),
      selectedBranch: null,
      isAllBranches: true,
      handleRetry: vi.fn(),
    });

    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={waEn}>
        <AdminCommunicationWhatsappLogsPage />
      </NextIntlClientProvider>,
    );

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByTestId('admin_communication-whatsapp-loading')).toBeInTheDocument();
    expect(screen.queryByTestId('admin_communication-page-state-011')).toBeNull();

    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('Permission denied')) },
    });
    try {
      mockUseData.mockReturnValue({
        logs: [{
          id: 'log-copy-1',
          student: 'Aman Verma',
          phone: '9876543211',
          message: 'Receipt ready',
          type: 'receipt',
          status: 'Delivered',
          dateTime: '2026-12-20 11:00 AM',
          error: '',
          dispatchMode: 'manual_free_web',
        }],
        isLoading: false,
        isError: false,
        isRetrying: false,
        errorMessage: '',
        refetch: vi.fn(),
        selectedBranch: null,
        isAllBranches: true,
        handleRetry: vi.fn(),
      });

      rerender(
        <NextIntlClientProvider locale="en" messages={waEn}>
          <AdminCommunicationWhatsappLogsPage />
        </NextIntlClientProvider>,
      );

      fireEvent.click(screen.getAllByTestId('admin_communication-whatsapp-view-log-copy-1')[0]);
      fireEvent.click(screen.getByTestId('admin_communication-modal-copy-log-copy-1'));

      const alertToast = await screen.findByTestId('admin_communication-whatsapp-toast');
      expect(alertToast).toHaveAttribute('role', 'alert');
      expect(alertToast).toHaveTextContent(waEn.ADMIN_COMMUNICATION.WHATSAPP_COPY_FAILED);
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: originalClipboard,
      });
    }
  });

  it('masks raw phones and hides full internal UUIDs in table columns, mobile cards, and ViewModal', () => {
    const rawUuid = '12345678-abcd-4000-8000-abcdef123456';
    const sampleLog = {
      id: rawUuid,
      student: 'Riya Sharma',
      phone: '+919876543210',
      message: 'Fee reminder',
      type: 'fee_reminder' as const,
      status: 'Failed' as const,
      dateTime: '2026-12-20 10:00 AM',
      error: 'Gateway error',
      dispatchMode: 'auto_api_single' as const,
    };

    const { unmount } = render(
      <NextIntlClientProvider locale="en" messages={waEn}>
        <AdminCommunicationWhatsappLogsViewModal
          viewLog={sampleLog}
          onClose={vi.fn()}
          onCopy={vi.fn()}
          onRetry={vi.fn()}
        />
        <AdminCommunicationWhatsappLogsMobileCards
          logs={[sampleLog]}
          onView={vi.fn()}
          onRetry={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getAllByText('***3210')).toHaveLength(2);
    expect(screen.queryByText(/9876543210/)).toBeNull();
    expect(screen.queryByTitle(rawUuid)).toBeNull();
    expect(screen.getByText('#12345678')).toBeInTheDocument();
    unmount();

    const cols = buildAdminCommunicationWhatsappLogColumns((k, v) => `${k}:${v?.phone ?? ''}`, vi.fn(), vi.fn());
    const studentCol = cols.find((c) => c.field === 'student');
    const actionsCol = cols.find((c) => !c.field);
    render(
      <div>
        {studentCol?.cellRenderer?.({ data: sampleLog, value: sampleLog.student })}
        {actionsCol?.cellRenderer?.({ data: sampleLog, value: undefined })}
      </div>,
    );
    expect(screen.getByText('***3210')).toBeInTheDocument();
    expect(screen.queryByText(/9876543210/)).toBeNull();
    expect(screen.getByRole('button', { name: /\*\*\*3210/ })).toBeInTheDocument();
  });
});
